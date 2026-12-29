/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Documents
 * File: PresentationStore.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.IO.Compression;
using System.Security.Cryptography;
using System.Xml;
using DocumentFormat.OpenXml.Packaging;
using SlideFiller.Application.Documents.Ports;
using SlideFiller.Domain.Documents.Presentations;
using SlideFiller.Infrastructure.Documents.Adapters.Presentations;
using SlideFiller.Shared;

namespace SlideFiller.Infrastructure.Documents.Services;

/// <summary>
///     Saves a presentation by leaving the entries of its zip that did not change where they are. What is new goes behind
///     them, then the parts every save changes, then the directory, so the next save only cuts off the end.
/// </summary>
internal sealed class PresentationStore : IPresentationStore
{
	/// <inheritdoc />
	public bool Recover(PresentationPaths paths)
	{
		paths = Full(paths);
		return UndoOf(paths).Apply(paths.Presentation);
	}

	/// <inheritdoc />
	public IPresentationFile Open(PresentationPaths paths)
	{
		paths = Full(paths);
		UndoOf(paths).Apply(paths.Presentation);
		return new HeldFile(paths);
	}

	/// <inheritdoc />
	public int Count(PresentationPaths paths, bool hasFile)
	{
		paths = Full(paths);
		try
		{
			using var spool = SlideSpool.Load(SlideSpool.PathIn(paths.Folder));
			if (spool is null) return 0;

			var (start, mark) = (0, 0U);
			if (hasFile && File.Exists(paths.Presentation))
			{
				using var file = File.OpenRead(paths.Presentation);
				if (file.Length > 0)
				{
					var (manifest, crc) = PresentationManifest.Read(file, ZipDirectory.Read(file).Items);
					(start, mark) = (manifest.SlideCount, crc);
				}
			}

			return spool.Header.Start == start && spool.Header.Mark == mark ? spool.Slides.Count : 0;
		}
		catch (Exception ex) when (ex is IOException or UnauthorizedAccessException || IsDamage(ex))
		{
			return 0;
		}
	}

	// What a file that is not a whole presentation makes the reading throw.
	private static bool IsDamage(Exception exception)
	{
		return exception is InvalidDataException or FileFormatException or OverflowException or XmlException;
	}

	private static PresentationPaths Full(PresentationPaths paths)
	{
		return new PresentationPaths(Path.GetFullPath(paths.Presentation), Path.GetFullPath(paths.Folder));
	}

	private static SaveUndo UndoOf(PresentationPaths paths)
	{
		return new SaveUndo(Path.Combine(paths.Folder, "save.undo"));
	}

	private sealed class HeldFile : IPresentationFile
	{
		private readonly PresentationPaths _paths;
		private readonly SaveUndo _undo;
		private readonly SlideHarvest _harvest;
		private FileStream? _file;
		private bool _isSaving;

		// What the file holds, where its directory begins, and what names its slides.
		private List<ZipItem> _items = [];
		private long _end;
		private PresentationManifest? _manifest;
		private uint _mark;

		// The finished slides that wait, and every entry that the file or they have.
		private SlideSpool? _spool;
		private string _key = string.Empty;
		private readonly HashSet<string> _names = new(StringComparer.OrdinalIgnoreCase);
		private int _number;

		public HeldFile(PresentationPaths paths)
		{
			_paths = paths;
			_undo = UndoOf(paths);
			_harvest = new SlideHarvest(_names.Contains);
			if (File.Exists(paths.Presentation)) _file = Hold(FileMode.Open);
		}

		public bool Exists => _file is { Length: > 0 };

		private string SpoolPath => SlideSpool.PathIn(_paths.Folder);

		public int SlideCount => _manifest?.SlideCount ?? 0;

		public Problem? Read()
		{
			var file = _file ?? throw new InvalidOperationException("There is no file to read.");
			var path = _paths.Presentation;
			try
			{
				file.Position = 0;
				if (OpenXmlPackage.IsEncryptedOfficeFile(file)) return new TemplateProblem.PasswordProtected(path);

				(_items, _end) = ZipDirectory.Read(file);
				(_manifest, _mark) = PresentationManifest.Read(file, _items);
			}
			catch (Exception ex) when (IsDamage(ex))
			{
				return new TemplateProblem.Corrupt(path);
			}

			_names.Clear();
			_names.UnionWith(_items.Select(item => item.Name));
			return null;
		}

		public bool Accepts(ReadOnlySlide slide)
		{
			// A new slide links these under the names the template gives them.
			var source = ((OpenXmlSlide)slide).Core;
			return Has(source.SlideLayoutPart) && (source.NotesSlidePart?.NotesMasterPart is not { } notes || Has(notes));

			bool Has(OpenXmlPart? part)
			{
				return part is not null && _names.Contains(part.Uri.OriginalString.TrimStart('/'));
			}
		}

		public IReadOnlyList<int> TakeOver(string key)
		{
			_key = key;
			_spool?.Dispose();
			_spool = SlideSpool.Load(SpoolPath);
			if (_spool is null) return [];

			if (_spool.Header != Header())
			{
				DropSpool();
				return [];
			}

			// A slide whose picture is gone or damaged is made again, and so are those after it.
			var checkedPictures = new Dictionary<string, bool>(StringComparer.Ordinal);
			var whole = _spool.Slides.TakeWhile(slide => !_names.Contains(slide.Name) && slide.Pictures.All(picture =>
				_names.Contains(picture.Entry) || IsThere(picture.Picture))).Count();
			// One that nothing is taken of is not held: the job may delete the folder under it.
			if (whole == 0)
			{
				DropSpool();
				return [];
			}

			_spool.Keep(whole);
			Reserve();
			return [.. _spool.Slides.Select(slide => slide.Warnings)];

			bool IsThere(string picture)
			{
				if (checkedPictures.TryGetValue(picture, out var known)) return known;

				var path = Path.Combine(_paths.Folder, picture);
				var isWhole = false;
				if (File.Exists(path))
				{
					using (var content = File.OpenRead(path))
					{
						isWhole = Convert.ToHexString(SHA256.HashData(content))
							.Equals(Path.GetFileNameWithoutExtension(picture), StringComparison.OrdinalIgnoreCase);
					}

					// A damaged one is written again for the slide that is made again.
					if (!isWhole) File.Delete(path);
				}

				return checkedPictures[picture] = isWhole;
			}
		}

		public void Replace()
		{
			Directory.CreateDirectory(Path.GetDirectoryName(_paths.Presentation)!);
			_undo.Write(Stream.Null, 0);
			_isSaving = true;
			_file ??= Hold(FileMode.OpenOrCreate);
			_file.SetLength(0);
			_items = [];
			_end = 0;
			_manifest = null;
			_names.Clear();
			Reserve();
		}

		public void Keep(Presentation presentation, int warnings)
		{
			if (_spool is null)
			{
				Directory.CreateDirectory(_paths.Folder);
				_spool = SlideSpool.Create(SpoolPath, Header());
			}

			_number = Math.Max(_number, (_manifest?.SlideCount ?? 0) + _spool.Slides.Count) + 1;
			while (_names.Contains($"ppt/slides/slide{_number}.xml")) _number++;

			((OpenXmlPresentation)presentation).TakeLast(_harvest, _number, slide =>
			{
				_spool.Append(slide.Name, warnings, slide.Entries, slide.Pictures);
				_names.UnionWith(slide.Entries.Select(entry => entry.Name));
			});
		}

		public void Save(Presentation presentation)
		{
			var file = _file ?? throw new InvalidOperationException("There is no file to save to.");
			// Elsewhere than on Windows a file can be deleted or replaced while it is held, and what is written then is lost.
			if (new FileInfo(_paths.Presentation).Length != file.Length)
				throw new IOException($"'{_paths.Presentation}' was replaced while it was being made.");

			// A file that is begun starts as the presentation, which has no slides of its own.
			using var frame = _manifest is null
				? ((OpenXmlPresentation)presentation).Store(_paths.Presentation)
				: null;
			var (items, manifest) = (_items, _manifest);
			if (frame is not null)
			{
				items = [.. ZipDirectory.Read(frame).Items.Where(item => !_harvest.Renamed.Contains(item.Name))];
				manifest = PresentationManifest.Read(frame, items).Manifest;
			}

			// Changed beside the one in use, which a save that fails leaves true.
			var changed = manifest!.Clone();
			var kept = frame is null ? items.Where(item => !changed.Rewrites(item.Name)).ToList() : [];
			// Read before the file is cut, because they are written again behind it.
			var again = items.Where(item => changed.Rewrites(item.Name) &&
			                                item.Name.StartsWith("docProps/", StringComparison.Ordinal))
				.Select(item => (Item: item, Content: Packed((Stream?)frame ?? file, item))).ToList();

			var end = FindEnd(kept);
			// Until a first save is done, undoing it means that there is no file.
			if (!_isSaving) _undo.Write(file, end);
			_isSaving = true;

			file.SetLength(end);
			file.Position = end;
			var added = new List<ZipItem>();
			if (frame is not null)
				added.AddRange(items.Where(item => !changed.Rewrites(item.Name))
					.Select(item => ZipDirectory.Copy(frame, item, file)));

			var names = kept.Concat(added).Select(item => item.Name).ToHashSet(StringComparer.OrdinalIgnoreCase);
			var pictures = new HashSet<string>(StringComparer.Ordinal);
			foreach (var slide in _spool?.Slides ?? [])
			{
				foreach (var entry in slide.Entries.Where(entry => names.Add(entry.Name)))
				{
					added.Add(ZipDirectory.AddPacked(file, entry.Name, entry.Method, entry.Crc, entry.Length,
						_spool!.Read(entry)));
					changed.AddType(entry.Name, entry.ContentType);
				}

				foreach (var (entry, picture) in slide.Pictures)
				{
					pictures.Add(picture);
					if (!names.Add(entry)) continue;

					added.Add(AddPicture(file, entry, picture));
					changed.AddType(entry, picture.EndsWith(".jpg", StringComparison.Ordinal) ? "image/jpeg" : "image/png");
				}

				changed.AddSlide(slide.Name);
			}

			added.AddRange(again.Select(entry => ZipDirectory.AddPacked(file, entry.Item.Name, entry.Item.Method,
				entry.Item.Crc, entry.Item.Length, entry.Content)));
			foreach (var (name, content) in changed.Write())
			{
				added.Add(ZipDirectory.AddPacked(file, name, ZipDirectory.Deflated, ZipDirectory.Crc(content),
					content.Length, ZipDirectory.Deflate(content)));
			}

			_end = file.Position;
			_items = [.. kept, .. added];
			ZipDirectory.Write(file, _items);
			file.Flush(true);
			Verify(file, added);

			_undo.Discard();
			_isSaving = false;
			_manifest = changed;
			_mark = added.First(item => item.Name.Equals(changed.Name, StringComparison.OrdinalIgnoreCase)).Crc;
			_names.Clear();
			_names.UnionWith(_items.Select(item => item.Name));
			// The slides are durable now, and only now.
			DropSpool();
			foreach (var picture in pictures) TryDelete(Path.Combine(_paths.Folder, picture));
		}

		public void Dispose()
		{
			_spool?.Dispose();
			try
			{
				_file?.Dispose();
			}
			catch (IOException) when (_isSaving)
			{
				// It writes what it still holds, which fails again on a full disk. The file is closed all the same.
			}

			if (!_isSaving) return;

			_isSaving = false;
			try
			{
				_undo.Apply(_paths.Presentation);
			}
			catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
			{
				// What undoes it stays for the next time.
			}
		}

		private SpoolHeader Header()
		{
			return new SpoolHeader(_key, _manifest?.SlideCount ?? 0, _manifest is null ? 0 : _mark);
		}

		// What waits keeps its names.
		private void Reserve()
		{
			foreach (var slide in _spool?.Slides ?? []) _names.UnionWith(slide.Entries.Select(entry => entry.Name));
		}

		private void DropSpool()
		{
			_spool?.Dispose();
			_spool = null;
			TryDelete(SpoolPath);
		}

		// What is durable must not fail for a file left behind: it goes with the folder, a spool no longer fits the file,
		// and the next one is written over it.
		private static void TryDelete(string path)
		{
			try
			{
				File.Delete(path);
			}
			catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
			{
			}
		}

		private FileStream Hold(FileMode mode)
		{
			return new FileStream(_paths.Presentation, mode, FileAccess.ReadWrite, FileShare.None);
		}

		private static byte[] Packed(Stream zip, ZipItem item)
		{
			using var copy = new MemoryStream();
			var copied = ZipDirectory.Copy(zip, item, copy);
			return copy.ToArray()[^(int)copied.Packed..];
		}

		// Where the last kept entry ends: at the next one, whatever that is.
		private long FindEnd(List<ZipItem> kept)
		{
			if (kept.Count == 0) return 0;

			var last = kept.Max(item => item.Offset);
			return _items.Select(item => item.Offset).Where(offset => offset > last).Append(_end).Min();
		}

		private ZipItem AddPicture(FileStream file, string name, string picture)
		{
			using var content = File.OpenRead(Path.Combine(_paths.Folder, picture));
			using var hash = SHA256.Create();
			using var hashed = new CryptoStream(content, hash, CryptoStreamMode.Read);
			var item = ZipDirectory.Add(file, name, hashed);
			return Convert.ToHexString(hash.Hash!)
				.Equals(Path.GetFileNameWithoutExtension(picture), StringComparison.OrdinalIgnoreCase)
				? item
				: throw new InvalidDataException($"The picture '{picture}' is not what was written.");
		}

		// The archive checks the CRC of what it reads.
		private static void Verify(FileStream file, List<ZipItem> added)
		{
			using var zip = new ZipArchive(file, ZipArchiveMode.Read, true);
			foreach (var item in added)
			{
				using var content = (zip.GetEntry(item.Name)
				                     ?? throw new InvalidDataException($"The entry '{item.Name}' is missing.")).Open();
				content.CopyTo(Stream.Null);
			}
		}
	}
}
