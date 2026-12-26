/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Generation.Tests
 * File: OriginalPictureTests.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using FluentAssertions;
using SlideFiller.Application.Generation.Logic;
using Xunit;

namespace SlideFiller.Application.Generation.Tests.Unit;

/// <summary>Unit tests for <see cref="OriginalPicture" />.</summary>
public sealed class OriginalPictureTests
{
	private static readonly byte[] Start = [0xFF, 0xD8];
	private static readonly byte[] End = [0xFF, 0xD9];
	private static readonly byte[] Jfif = Segment(0xE0, [.. "JFIF\0"u8, 1, 1, 0, 0, 1, 0, 1, 0, 0]);
	private static readonly byte[] Frame = Segment(0xC0, [8, 0, 1, 0, 1, 3]);
	private static readonly byte[] Scan = [.. Segment(0xDA, [1]), 5, 0xFF, 0, 6, 0xFF, 0xD0, 7];

	/// <summary>The pixels of a JPEG stay; metadata between any segments and a second picture behind it go.</summary>
	[Fact]
	public void Read_JpegWithMetadata_KeepsOnlyThePicture()
	{
		var secret = "SECRET"u8.ToArray();
		byte[] file =
		[
			.. Start, .. Jfif, .. Segment(0xE1, secret), .. Segment(0xE2, secret), .. Segment(0xFE, secret), 0xFF,
			.. Frame, .. Scan, .. Segment(0xE1, secret), .. Segment(0xC4, [9]), .. Scan, .. End, .. Start, .. secret
		];

		var picture = Read(file)!;

		picture.Extension.Should().Be(".jpg");
		picture.Content.ToArray().Should()
			.Equal([.. Start, .. Jfif, .. Frame, .. Scan, .. Segment(0xC4, [9]), .. Scan, .. End]);
	}

	/// <summary>A JPEG not every program shows, or that ends too early, is left to the image library.</summary>
	[Theory]
	[InlineData(0xC0, 8, 4)]
	[InlineData(0xC1, 12, 3)]
	[InlineData(0xC3, 8, 3)]
	[InlineData(0xC9, 8, 3)]
	public void Read_UncommonJpeg_GivesNothing(byte marker, byte bits, byte colours)
	{
		Read([.. Start, .. Segment(marker, [bits, 0, 1, 0, 1, colours]), .. Scan, .. End]).Should().BeNull();
	}

	/// <summary>A file that is cut off at any place gives nothing and does not throw.</summary>
	[Fact]
	public void Read_CutOffAnywhere_GivesNothing()
	{
		byte[] jpeg = [.. Start, .. Jfif, .. Frame, .. Scan, .. End];
		byte[] png = [.. Signature, .. Chunk("IHDR", [1, 2]), .. Chunk("IDAT", [3]), .. Chunk("IEND", [])];

		foreach (var file in new[] { jpeg, png })
		{
			Read(file).Should().NotBeNull();
			for (var length = 0; length < file.Length; length++) Read(file[..length]).Should().BeNull($"of {length}");
		}
	}

	/// <summary>A PNG keeps its pixels and its transparency, and loses its texts and further frames.</summary>
	[Fact]
	public void Read_Png_KeepsOnlyThePicture()
	{
		var header = Chunk("IHDR", [1, 2]);
		var clear = Chunk("tRNS", [4]);
		var pixels = Chunk("IDAT", [3]);
		byte[] file =
		[
			.. Signature, .. header, .. Chunk("acTL", [2]), .. Chunk("eXIf", [7]), .. clear, .. Chunk("tEXt", [7]),
			.. pixels, .. Chunk("fdAT", [8]), .. Chunk("IEND", []), 1, 2, 3
		];

		var picture = Read(file)!;

		picture.Extension.Should().Be(".png");
		picture.Content.ToArray().Should().Equal([.. Signature, .. header, .. clear, .. pixels, .. Chunk("IEND", [])]);
	}

	private static byte[] Signature => [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];

	private static SlidePicture? Read(byte[] file)
	{
		using var stream = new MemoryStream(file);
		return OriginalPicture.Read(stream);
	}

	private static byte[] Segment(byte marker, byte[] data)
	{
		return [0xFF, marker, 0, (byte)(data.Length + 2), .. data];
	}

	private static byte[] Chunk(string type, byte[] data)
	{
		return [0, 0, 0, (byte)data.Length, .. System.Text.Encoding.ASCII.GetBytes(type), .. data, 0, 0, 0, 0];
	}
}
