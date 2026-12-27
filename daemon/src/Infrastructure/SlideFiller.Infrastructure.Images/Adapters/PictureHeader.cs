/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Images
 * File: PictureHeader.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Buffers.Binary;
using System.Drawing;
using System.Text;
using SlideFiller.Domain.Images;

namespace SlideFiller.Infrastructure.Images.Adapters;

internal enum PictureFormat
{
	/// <summary>What libvips reads.</summary>
	Other,
	Bmp,
	Heic,

	/// <summary>A HEIF file whose brands do not say how its pictures are compressed.</summary>
	Mif1,

	/// <summary>Moving HEIC pictures.</summary>
	Sequence
}

/// <summary>What the first bytes of a file say about the pictures libvips does not read.</summary>
internal static class PictureHeader
{
	/// <summary>The bytes <see cref="Recognise" /> and <see cref="ReadBmp" /> look at.</summary>
	public const int Length = 512;

	public const int MaxSide = 16384;
	private const long MaxPixels = 128_000_000;

	public static PictureFormat Recognise(ReadOnlySpan<byte> head)
	{
		if (head.Length >= 30 && head.StartsWith("BM"u8)
		    && BinaryPrimitives.ReadInt32LittleEndian(head[14..]) is 12 or 40 or 52 or 56 or 64 or 108 or 124)
			return PictureFormat.Bmp;

		if (head.Length < 12 || !head[4..8].SequenceEqual("ftyp"u8)) return PictureFormat.Other;

		// The major brand, then behind its version the compatible ones, up to the end of the box.
		var end = (int)Math.Min(BinaryPrimitives.ReadUInt32BigEndian(head), (uint)head.Length);
		var brands = new List<string> { Brand(head, 8) };
		for (var at = 16; at + 4 <= end; at += 4)
			brands.Add(Brand(head, at));

		if (brands.Any(b => b is "avif" or "avis")) return PictureFormat.Other;
		if (brands[0] is "hevc" or "hevx" or "msf1") return PictureFormat.Sequence;
		if (brands.Any(b => b is "heic" or "heix" or "heim" or "heis")) return PictureFormat.Heic;
		return brands.Contains("mif1") ? PictureFormat.Mif1 : PictureFormat.Other;
	}

	/// <summary>The size a BMP says it has. A negative height only says that the first row is the top one.</summary>
	public static ImageMetadata ReadBmp(ReadOnlySpan<byte> head)
	{
		var core = BinaryPrimitives.ReadInt32LittleEndian(head[14..]) == 12;
		var width = core
			? BinaryPrimitives.ReadUInt16LittleEndian(head[18..])
			: BinaryPrimitives.ReadInt32LittleEndian(head[18..]);
		var height = core
			? BinaryPrimitives.ReadUInt16LittleEndian(head[20..])
			: Math.Abs(BinaryPrimitives.ReadInt32LittleEndian(head[22..]));
		var bits = BinaryPrimitives.ReadUInt16LittleEndian(head[(core ? 24 : 28)..]);
		return new ImageMetadata(new Size(width, height), bits == 32 ? 4 : 3);
	}

	/// <summary>Refuses, before any pixel is decoded, a picture too large to hold.</summary>
	/// <exception cref="InvalidDataException">The size is not one of a picture that can be read.</exception>
	public static void CheckSize(Size size)
	{
		if (size.Width is <= 0 or > MaxSide || size.Height is <= 0 or > MaxSide
		                                    || (long)size.Width * size.Height > MaxPixels)
			throw new InvalidDataException($"A picture of {size.Width} x {size.Height} pixels is not accepted.");
	}

	/// <summary>
	///     Whether a HEIF file ends before a box that holds the picture does. Not every decoder says so itself.
	/// </summary>
	public static bool IsCut(Stream file)
	{
		Span<byte> box = stackalloc byte[16];
		for (long at = 0; at + 8 <= file.Length;)
		{
			file.Position = at;
			var read = file.ReadAtLeast(box, box.Length, throwOnEndOfStream: false);
			ulong size = BinaryPrimitives.ReadUInt32BigEndian(box);
			if (size == 1 && read == box.Length) size = BinaryPrimitives.ReadUInt64BigEndian(box[8..]);
			// 0 is a box that reaches to the end of the file, and less than a header is not a box.
			if (size < 8) return false;
			if (size > (ulong)(file.Length - at))
				return box[4..8].SequenceEqual("meta"u8) || box[4..8].SequenceEqual("mdat"u8);
			at += (long)size;
		}

		return false;
	}

	private static string Brand(ReadOnlySpan<byte> head, int at)
	{
		return Encoding.Latin1.GetString(head.Slice(at, 4));
	}
}
