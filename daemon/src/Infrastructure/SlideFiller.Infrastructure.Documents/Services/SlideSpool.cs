/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Documents
 * File: SlideSpool.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.IO.Compression;
using System.Text;
using SlideFiller.Infrastructure.Documents.Adapters.Presentations;

namespace SlideFiller.Infrastructure.Documents.Services;

/// <summary>Where a spool begins: it is only of use to the file and the run it was begun with.</summary>
/// <param name="Key">The template version, recipe and row selection of the run.</param>
/// <param name="Start">The slides the file had.</param>
/// <param name="Mark">The CRC of the slide list the file had, 0 when there was no file.</param>
internal readonly record struct SpoolHeader(string Key, int Start, uint Mark);

/// <summary>A packed zip entry in the spool.</summary>
internal sealed record SpoolEntry(
	string Name,
	string ContentType,
	ushort Method,
	uint Crc,
	long Length,
	long Offset,
	int Packed);

/// <summary>A finished slide in the spool.</summary>
/// <param name="Name">The entry of the slide itself.</param>
/// <param name="Warnings">The warnings its row gave.</param>
/// <param name="Entries">The packed entries it brings.</param>
/// <param name="Pictures">The entries whose content waits in the working folder, with the file names there.</param>
/// <param name="End">Where its record ends.</param>
internal sealed record SpoolSlide(
	string Name,
	int Warnings,
	IReadOnlyList<SpoolEntry> Entries,
	IReadOnlyList<(string Entry, string Picture)> Pictures,
	long End);

/// <summary>
///     The finished slides that are not yet in the presentation, packed. Each record has its length and CRC, so one that
///     was cut off or damaged is told from a whole one. Records are not flushed to the disk: a process that dies keeps
///     them, a power cut may not.
/// </summary>
internal sealed class SlideSpool : IDisposable
{
	private const uint Magic = 0x31505346; // "FSP1"
	private const int Chunk = 1 << 16;

	private readonly FileStream _file;
	private readonly List<SpoolSlide> _slides = [];
	private long _begin;
	private byte[] _buffer = [];

	private SlideSpool(FileStream file, SpoolHeader header)
	{
		_file = file;
		Header = header;
	}

	public SpoolHeader Header { get; }

	public IReadOnlyList<SpoolSlide> Slides => _slides;

	/// <inheritdoc />
	public void Dispose()
	{
		try
		{
			_file.Dispose();
		}
		catch (IOException)
		{
			// What it still holds does not fit on the disk; the record it belongs to is then not whole.
		}
	}

	public static string PathIn(string folder)
	{
		return Path.Combine(folder, "slides.tmp");
	}

	public static SlideSpool Create(string path, SpoolHeader header)
	{
		var spool = new SlideSpool(new FileStream(path, FileMode.Create, FileAccess.ReadWrite, FileShare.Read), header);
		spool.Write(writer =>
		{
			writer.Write(Magic);
			writer.Write(header.Key);
			writer.Write(header.Start);
			writer.Write(header.Mark);
		});
		spool._begin = spool._file.Position;
		return spool;
	}

	/// <summary>Opens a spool with its whole slides, or returns <see langword="null" /> when there is none.</summary>
	public static SlideSpool? Load(string path)
	{
		if (!File.Exists(path)) return null;

		var file = new FileStream(path, FileMode.Open, FileAccess.ReadWrite, FileShare.Read);
		SlideSpool? spool = null;
		var buffer = Array.Empty<byte>();
		while (ReadRecord(file, ref buffer) is var (size, at))
		{
			using var reader = new BinaryReader(new MemoryStream(buffer, 0, size, false));
			if (spool is null)
			{
				if (reader.ReadUInt32() != Magic) break;
				spool = new SlideSpool(file,
					new SpoolHeader(reader.ReadString(), reader.ReadInt32(), reader.ReadUInt32()))
				{
					_begin = file.Position
				};
			}
			else
			{
				spool._slides.Add(Parse(reader, at, file.Position));
			}
		}

		if (spool is null) file.Dispose();
		else file.Position = spool._slides.Count == 0 ? spool._begin : spool._slides[^1].End;
		return spool;
	}

	/// <summary>
	///     Appends a slide. Its entries are compressed straight into the file, and the length and CRC of the record are
	///     filled in last, so a record that was cut off is never taken for a whole one.
	/// </summary>
	public void Append(string name, int warnings,
		IReadOnlyList<(string Name, string ContentType, Action<Stream> Write)> entries,
		IReadOnlyList<(string Entry, string Picture)> pictures)
	{
		var start = _file.Position;
		// A length that no record has, until the record is whole.
		Span<byte> head = stackalloc byte[8];
		head.Fill(byte.MaxValue);
		_file.Write(head);

		var added = new List<SpoolEntry>(entries.Count);
		using (var writer = new BinaryWriter(_file, Encoding.UTF8, true))
		{
			writer.Write(name);
			writer.Write(warnings);
			writer.Write(pictures.Count);
			foreach (var (entry, picture) in pictures)
			{
				writer.Write(entry);
				writer.Write(picture);
			}

			writer.Write(entries.Count);
			foreach (var (entry, type, write) in entries)
			{
				writer.Write(entry);
				writer.Write(type);
				writer.Write(ZipDirectory.Deflated);
				writer.Flush();
				// The CRC, the length and the packed length of the entry.
				var sizes = _file.Position;
				writer.Write(0U);
				writer.Write(0L);
				writer.Write(0);
				writer.Flush();

				var offset = _file.Position;
				uint crc;
				long length;
				using (var deflate = new DeflateStream(_file, CompressionLevel.Optimal, true))
				using (var counted = new CountedStream(deflate))
				{
					write(counted);
					(crc, length) = (counted.Crc, counted.Length);
				}

				var packed = checked((int)(_file.Position - offset));
				_file.Position = sizes;
				writer.Write(crc);
				writer.Write(length);
				writer.Write(packed);
				writer.Flush();
				_file.Position = offset + packed;
				added.Add(new SpoolEntry(entry, type, ZipDirectory.Deflated, crc, length, offset, packed));
			}
		}

		var end = _file.Position;
		_file.Position = start + 8;
		var sum = 0U;
		for (var left = end - _file.Position; left > 0;)
		{
			var read = _file.Read(Buffer((int)Math.Min(left, Chunk)));
			if (read == 0) throw new EndOfStreamException();
			sum = ZipDirectory.Crc(sum, _buffer.AsSpan(0, read));
			left -= read;
		}

		BitConverter.TryWriteBytes(head, checked((int)(end - start - 8)));
		BitConverter.TryWriteBytes(head[4..], sum);
		_file.Position = start;
		_file.Write(head);
		_file.Position = end;
		_file.Flush();
		_slides.Add(new SpoolSlide(name, warnings, added, pictures, end));
	}

	/// <summary>The packed bytes of an entry, good until the next call.</summary>
	public ReadOnlySpan<byte> Read(SpoolEntry entry)
	{
		var end = _file.Position;
		var content = Buffer(entry.Packed);
		_file.Position = entry.Offset;
		_file.ReadExactly(content);
		_file.Position = end;
		return content;
	}

	// One array for the whole worksheet: new ones of this size pile up until a full collection.
	private Span<byte> Buffer(int length)
	{
		if (_buffer.Length < length) _buffer = new byte[Math.Max(length, Math.Max(Chunk, _buffer.Length * 2))];
		return _buffer.AsSpan(0, length);
	}

	/// <summary>Drops every slide after the first <paramref name="count" />, and whatever is not whole.</summary>
	public void Keep(int count)
	{
		_slides.RemoveRange(count, _slides.Count - count);
		_file.SetLength(count == 0 ? _begin : _slides[^1].End);
		_file.Position = _file.Length;
	}

	private void Write(Action<BinaryWriter> fill)
	{
		using var payload = new MemoryStream();
		using (var writer = new BinaryWriter(payload, Encoding.UTF8, true))
		{
			fill(writer);
		}

		var content = payload.GetBuffer().AsSpan(0, (int)payload.Length);
		Span<byte> head = stackalloc byte[8];
		BitConverter.TryWriteBytes(head, content.Length);
		BitConverter.TryWriteBytes(head[4..], ZipDirectory.Crc(content));
		_file.Write(head);
		_file.Write(content);
		_file.Flush();
	}

	private static (int Length, long At)? ReadRecord(FileStream file, ref byte[] buffer)
	{
		Span<byte> head = stackalloc byte[8];
		if (file.ReadAtLeast(head, head.Length, false) < head.Length) return null;

		// Zeros, as a power cut can leave them, would pass for an empty record.
		var length = BitConverter.ToInt32(head);
		if (length <= 0 || length > file.Length - file.Position) return null;

		var at = file.Position;
		if (buffer.Length < length) buffer = new byte[length];
		var payload = buffer.AsSpan(0, length);
		file.ReadExactly(payload);
		return ZipDirectory.Crc(payload) == BitConverter.ToUInt32(head[4..]) ? (length, at) : null;
	}

	// A record whose CRC holds is what Append wrote.
	private static SpoolSlide Parse(BinaryReader reader, long at, long end)
	{
		var name = reader.ReadString();
		var warnings = reader.ReadInt32();
		var pictures = new (string, string)[reader.ReadInt32()];
		for (var i = 0; i < pictures.Length; i++) pictures[i] = (reader.ReadString(), reader.ReadString());

		var entries = new SpoolEntry[reader.ReadInt32()];
		for (var i = 0; i < entries.Length; i++)
		{
			var (entry, type, method, crc) =
				(reader.ReadString(), reader.ReadString(), reader.ReadUInt16(), reader.ReadUInt32());
			var (length, packed) = (reader.ReadInt64(), reader.ReadInt32());
			entries[i] = new SpoolEntry(entry, type, method, crc, length, at + reader.BaseStream.Position, packed);
			reader.BaseStream.Position += packed;
		}

		return new SpoolSlide(name, warnings, entries, pictures, end);
	}

	// Counts what goes through to be compressed.
	private sealed class CountedStream(Stream target) : Stream
	{
		private long _length;

		public uint Crc { get; private set; }

		public override long Length => _length;

		public override long Position
		{
			get => _length;
			set => throw new NotSupportedException();
		}

		public override bool CanRead => false;
		public override bool CanSeek => false;
		public override bool CanWrite => true;

		public override void Write(ReadOnlySpan<byte> buffer)
		{
			Crc = ZipDirectory.Crc(Crc, buffer);
			_length += buffer.Length;
			target.Write(buffer);
		}

		public override void Write(byte[] buffer, int offset, int count)
		{
			Write(buffer.AsSpan(offset, count));
		}

		public override void Flush()
		{
		}

		public override int Read(byte[] buffer, int offset, int count)
		{
			throw new NotSupportedException();
		}

		public override long Seek(long offset, SeekOrigin origin)
		{
			throw new NotSupportedException();
		}

		public override void SetLength(long value)
		{
			throw new NotSupportedException();
		}
	}
}
