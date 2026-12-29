/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Generation
 * File: OriginalPicture.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Buffers.Binary;
using System.Drawing;

namespace SlideFiller.Application.Generation.Logic;

/// <summary>A picture that goes into a slide.</summary>
/// <param name="Content">The file.</param>
/// <param name="Extension">Its extension, <c>.png</c> or <c>.jpg</c>.</param>
/// <param name="Area">The part of it the slide shows, in fractions of its size.</param>
internal sealed record SlidePicture(MemoryStream Content, string Extension, RectangleF Area)
{
	/// <summary>The area of a picture that is shown whole.</summary>
	public static readonly RectangleF Whole = new(0, 0, 1, 1);
}

/// <summary>
///     Copies a JPEG or PNG without compressing it again. Only what the pixels need is taken over: no place, camera,
///     thumbnail or comment, no further frames, and nothing that follows the picture in the file.
/// </summary>
internal static class OriginalPicture
{
	private static ReadOnlySpan<byte> PngSignature => [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];

	/// <summary>Reads a picture.</summary>
	/// <param name="file">The file.</param>
	/// <returns>The whole picture, or <see langword="null" /> when it is not a JPEG or PNG every program can show.</returns>
	public static SlidePicture? Read(Stream file)
	{
		using var buffer = new MemoryStream();
		file.CopyTo(buffer);
		var content = buffer.GetBuffer().AsSpan(0, (int)buffer.Length);

		var picture = new MemoryStream(content.Length);
		if (content.StartsWith(PngSignature))
			return CopyPng(content, picture) ? new SlidePicture(picture, ".png", SlidePicture.Whole) : null;
		if (content.StartsWith((ReadOnlySpan<byte>)[0xFF, 0xD8]))
			return CopyJpeg(content, picture) ? new SlidePicture(picture, ".jpg", SlidePicture.Whole) : null;
		return null;
	}

	// A chunk is its length, its type, the data and a checksum.
	private static bool CopyPng(ReadOnlySpan<byte> file, MemoryStream picture)
	{
		picture.Write(PngSignature);
		for (var rest = file[PngSignature.Length..]; rest.Length >= 12;)
		{
			var length = BinaryPrimitives.ReadUInt32BigEndian(rest);
			if (length > rest.Length - 12) return false;

			var chunk = rest[..((int)length + 12)];
			var type = chunk.Slice(4, 4);
			if (type.SequenceEqual("IHDR"u8) || type.SequenceEqual("PLTE"u8) || type.SequenceEqual("tRNS"u8)
			    || type.SequenceEqual("IDAT"u8) || type.SequenceEqual("IEND"u8)) picture.Write(chunk);
			if (type.SequenceEqual("IEND"u8)) return true;

			rest = rest[chunk.Length..];
		}

		return false;
	}

	// A segment is 0xFF, its marker, its length and the data. The pixels follow the segment "start of scan".
	private static bool CopyJpeg(ReadOnlySpan<byte> file, MemoryStream picture)
	{
		picture.Write(file[..2]);
		var rest = file[2..];
		while (rest.Length >= 2 && rest[0] == 0xFF)
		{
			var marker = rest[1];
			switch (marker)
			{
				case 0xFF:
					rest = rest[1..];
					continue;
				case 0xD9:
					picture.Write(rest[..2]);
					return true;
			}

			if (rest.Length < 4) return false;
			var length = BinaryPrimitives.ReadUInt16BigEndian(rest[2..]);
			if (length < 2 || length > rest.Length - 2) return false;

			var segment = rest[..(length + 2)];
			rest = rest[segment.Length..];
			if (IsFrame(marker) && !IsCommon(segment)) return false;
			if (!IsMetadata(segment)) picture.Write(segment);
			if (marker != 0xDA) continue;

			var end = PixelsEnd(rest);
			if (end < 0) return false;
			picture.Write(rest[..end]);
			rest = rest[end..];
		}

		return false;
	}

	private static bool IsFrame(byte marker)
	{
		return marker is >= 0xC0 and <= 0xCF and not (0xC4 or 0xC8 or 0xCC);
	}

	// Baseline or progressive, with 8 bits, in grey or three colours.
	private static bool IsCommon(ReadOnlySpan<byte> frame)
	{
		return frame.Length >= 10 && frame[1] is 0xC0 or 0xC2 && frame[4] == 8 && frame[9] is 1 or 3;
	}

	// The two that tell how the colours are stored stay, unless the first holds a thumbnail.
	private static bool IsMetadata(ReadOnlySpan<byte> segment)
	{
		var data = segment[4..];
		return segment[1] switch
		{
			0xE0 => !data.StartsWith("JFIF\0"u8) || data.Length != 14,
			0xEE => !data.StartsWith("Adobe"u8) || data.Length != 12,
			0xFE => true,
			var marker => marker is >= 0xE1 and <= 0xEF
		};
	}

	// Within the pixels 0xFF is followed by 0 or by a restart marker.
	private static int PixelsEnd(ReadOnlySpan<byte> rest)
	{
		for (var at = 0;; at += 2)
		{
			var next = rest[at..].IndexOf((byte)0xFF);
			if (next < 0 || at + next + 1 >= rest.Length) return -1;
			at += next;
			if (rest[at + 1] is not (0 or (>= 0xD0 and <= 0xD7))) return at;
		}
	}
}

/// <summary>A cut picture that waits in the working folder for its slide.</summary>
/// <param name="Path">Where it waits.</param>
/// <param name="Name">The name its slide links it under.</param>
/// <param name="Area">The area of it that is shown.</param>
internal sealed record StagedPicture(string Path, string Name, RectangleF Area);
