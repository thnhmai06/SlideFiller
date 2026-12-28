/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Images.Tests
 * File: OwnDecoderTests.cs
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
using FluentAssertions;
using NetVips;
using SlideFiller.Infrastructure.Images.Services;
using Xunit;
using NetVipsImage = NetVips.Image;

namespace SlideFiller.Infrastructure.Images.Tests.Integration;

/// <summary>
///     The pictures libvips does not read: BMP and HEIC. Every system expects the same of them.
/// </summary>
/// <remarks>
///     The BMP files are written here. The files of <c>tests/fixtures/pictures</c> show four quadrants, red, green,
///     blue and white, and were made with libheif's <c>heif-enc -q 90</c>:
///     <list type="bullet">
///         <item>
///             <c>rotated.heic</c>: as an iPhone writes a portrait photo, from a 128 x 96 JPEG with EXIF orientation 6,
///             which becomes <c>irot</c> and stays in the EXIF data.
///         </item>
///         <item><c>p3.heic</c>: from a JPEG in Display P3 (<c>vips icc_transform in.png p3.jpg p3</c>).</item>
///         <item><c>ten-bit.heic</c>: <c>-b 10</c> from a 16-bit PNG.</item>
///         <item><c>alpha.heic</c>: from an RGBA PNG whose red quadrant is half transparent.</item>
///         <item><c>still.avif</c>: <c>-A</c> from a PNG.</item>
///     </list>
/// </remarks>
[Trait("Category", "Integration")]
public sealed class OwnDecoderTests : IDisposable
{
	private const int Width = 128;
	private const int Height = 96;

	private static readonly byte[][] Quadrants = [[255, 0, 0], [0, 200, 0], [0, 0, 255], [255, 255, 255]];

	private readonly VipsImageLoader _loader = new();
	private readonly string _folder = Directory.CreateTempSubdirectory().FullName;

	/// <inheritdoc />
	public void Dispose()
	{
		Directory.Delete(_folder, true);
	}

	/// <summary>A HEIC comes out upright, in sRGB with 8 bits, and goes into a slide as a new PNG.</summary>
	[Theory]
	[InlineData("rotated.heic", 96, 128, 3)]
	[InlineData("p3.heic", Width, Height, 3)]
	[InlineData("ten-bit.heic", Width, Height, 3)]
	[InlineData("alpha.heic", Width, Height, 4)]
	public void Open_Heic_UprightSrgb(string name, int width, int height, int bands)
	{
		AssertQuadrants(Fixture(name), width, height, bands);
	}

	/// <summary>The half transparent quadrant of a HEIC keeps its alpha.</summary>
	[Fact]
	public void Open_HeicWithAlpha_KeepsIt()
	{
		using var png = Encoded(Fixture("alpha.heic"));

		png.Getpoint(Width / 4, Height / 4)[3].Should().BeApproximately(128, 4);
		png.Getpoint(Width * 3 / 4, Height / 4)[3].Should().BeApproximately(255, 4);
	}

	/// <summary>Every common layout of a BMP gives the same picture.</summary>
	[Theory]
	[InlineData(24, false)]
	[InlineData(24, true)]
	[InlineData(32, false)]
	[InlineData(8, false)]
	public void Open_Bmp_SamePicture(int bits, bool topDown)
	{
		AssertQuadrants(Write($"{bits}.bmp", Bmp(bits, topDown)), Width, Height, bits == 32 ? 4 : 3);
	}

	/// <summary>A BMP of one bit is a grey picture.</summary>
	[Fact]
	public void Open_OneBitBmp_Grey()
	{
		using var png = Encoded(Write("1.bmp", Bmp(1, false)));

		png.Bands.Should().Be(1);
		png.Getpoint(Width / 4, Height / 4)[0].Should().Be(0);
		png.Getpoint(Width * 3 / 4, Height / 4)[0].Should().Be(255);
	}

	/// <summary>The fourth byte of a 32-bit BMP without a mask for alpha is unused, so the picture is not transparent.</summary>
	[Fact]
	public void Open_BmpWithUnusedByte_NotTransparent()
	{
		var path = Write("unused.bmp", BmpWithUnusedByte());

		AssertQuadrants(path, Width, Height, 3);
	}

	/// <summary>What a file holds decides, not its name.</summary>
	[Fact]
	public void Open_WrongExtension_ReadByContent()
	{
		AssertQuadrants(Write("photo.png", File.ReadAllBytes(Fixture("p3.heic"))), Width, Height, 3);
		AssertQuadrants(Write("photo.jpg", Bmp(24, false)), Width, Height, 3);
	}

	/// <summary>A HEIF file that only says <c>mif1</c> is a HEIC when its pictures are HEVC.</summary>
	[Fact]
	public void Open_OnlyMif1_ReadAsHeic()
	{
		AssertQuadrants(Write("mif1.heic", Brands("mif1")), Width, Height, 3);
	}

	/// <summary>Moving HEIC pictures are refused like the other moving pictures.</summary>
	[Fact]
	public void Open_Sequence_Refused()
	{
		var path = Write("moving.heic", Brands("hevc"));

		_loader.Invoking(l => l.Open(path)).Should().Throw<VipsException>();
	}

	/// <summary>An AVIF is a HEIF file that libvips reads, so it is left to libvips.</summary>
	[Fact]
	public void Open_Avif_LeftToLibvips()
	{
		using var image = _loader.Open(Fixture("still.avif"));

		image.Source.Should().Be(new Rectangle(0, 0, Width, Height));
	}

	/// <summary>A file cut off in the middle is an ordinary error.</summary>
	[Theory]
	[InlineData("heic")]
	[InlineData("bmp")]
	public void Open_CutOff_Throws(string kind)
	{
		var whole = kind == "bmp" ? Bmp(24, false) : File.ReadAllBytes(Fixture("p3.heic"));
		var path = Write($"cut.{kind}", whole[..(whole.Length - 100)]);

		_loader.Invoking(l => l.Open(path)).Should().Throw<Exception>()
			.Which.Should().Match(e => !Application.Images.Ports.IImageLoader.IsBroken((Exception)e));
	}

	/// <summary>A header that claims a huge picture is refused before anything is decoded.</summary>
	[Theory]
	[InlineData("heic", 20000, 100)]
	[InlineData("heic", 16000, 16000)]
	[InlineData("bmp", 20000, 100)]
	[InlineData("bmp", 16000, 16000)]
	public void TryGetMetadata_HugeHeader_Refused(string kind, int width, int height)
	{
		var bytes = kind == "bmp" ? Bmp(24, false) : File.ReadAllBytes(Fixture("p3.heic"));
		// The size is behind the DIB header size of a BMP, and behind the version of the ispe box of a HEIF file.
		var at = kind == "bmp" ? 18 : bytes.AsSpan().IndexOf("ispe"u8) + 8;
		Span<byte> size = bytes.AsSpan(at, 8);
		if (kind == "bmp")
		{
			BinaryPrimitives.WriteInt32LittleEndian(size, width);
			BinaryPrimitives.WriteInt32LittleEndian(size[4..], height);
		}
		else
		{
			BinaryPrimitives.WriteInt32BigEndian(size, width);
			BinaryPrimitives.WriteInt32BigEndian(size[4..], height);
		}

		var path = Write($"huge.{kind}", bytes);

		_loader.TryGetMetadata(path, out _).Should().BeFalse();
		_loader.Invoking(l => l.Open(path)).Should().Throw<Exception>();
	}

	/// <summary>The header gives the size of the picture as it is shown.</summary>
	[Theory]
	[InlineData("rotated.heic", 96, 128)]
	[InlineData("alpha.heic", Width, Height)]
	public void TryGetMetadata_Heic_ShownSize(string name, int width, int height)
	{
		_loader.TryGetMetadata(Fixture(name), out var metadata).Should().BeTrue();

		metadata.Size.Should().Be(new Size(width, height));
	}

	/// <summary>A downloaded BMP is accepted by its header.</summary>
	[Fact]
	public void TryGetMetadata_TopDownBmp_Size()
	{
		_loader.TryGetMetadata(Write("top.bmp", Bmp(24, true)), out var metadata).Should().BeTrue();

		metadata.Size.Should().Be(new Size(Width, Height));
	}

	#region Helpers

	private static string Fixture(string name)
	{
		return Path.Combine(AppContext.BaseDirectory, "Pictures", name);
	}

	private string Write(string name, byte[] bytes)
	{
		var path = Path.Combine(_folder, name);
		File.WriteAllBytes(path, bytes);
		return path;
	}

	// p3.heic with every brand of its ftyp box replaced.
	private static byte[] Brands(string brand)
	{
		var bytes = File.ReadAllBytes(Fixture("p3.heic"));
		var end = BinaryPrimitives.ReadInt32BigEndian(bytes);
		for (var at = 8; at < end; at += 4)
			if (at != 12)
				Encoding.ASCII.GetBytes(brand, bytes.AsSpan(at, 4));
		return bytes;
	}

	private NetVipsImage Encoded(string path)
	{
		using var image = _loader.Open(path);
		image.Source.Should().BeNull("the file itself must never be put into a slide");
		var png = new MemoryStream();
		image.Encode(png);
		return NetVipsImage.NewFromBuffer(png.ToArray());
	}

	private void AssertQuadrants(string path, int width, int height, int bands)
	{
		using var png = Encoded(path);

		(png.Width, png.Height, png.Bands).Should().Be((width, height, bands));
		png.GetFields().Should().NotContain(["exif-data", "icc-profile-data", "orientation"]);
		for (var i = 0; i < Quadrants.Length; i++)
		{
			var pixel = png.Getpoint((width / 4) + ((i % 2) * width / 2), (height / 4) + (i / 2 * height / 2));
			for (var band = 0; band < 3; band++)
				pixel[band].Should().BeApproximately(Quadrants[i][band], 12, "quadrant {0}, band {1}", i, band);
		}
	}

	// 32 bits behind the oldest common header, as Windows writes a screenshot: the fourth byte is 0.
	private static byte[] BmpWithUnusedByte()
	{
		var file = Bmp(32, false);
		var pixels = file.AsSpan(14 + 108).ToArray();
		for (var at = 3; at < pixels.Length; at += 4) pixels[at] = 0;
		byte[] old = [.. file.AsSpan(0, 14 + 40), .. pixels];
		BinaryPrimitives.WriteInt32LittleEndian(old.AsSpan(2), old.Length);
		BinaryPrimitives.WriteInt32LittleEndian(old.AsSpan(10), 14 + 40);
		BinaryPrimitives.WriteInt32LittleEndian(old.AsSpan(14), 40);
		BinaryPrimitives.WriteInt32LittleEndian(old.AsSpan(30), 0); // BI_RGB
		return old;
	}

	// The quadrants as a BMP. With one bit they are black and white by turns.
	private static byte[] Bmp(int bits, bool topDown)
	{
		// 32 bits with alpha need the version 4 header, which says where the alpha is.
		var header = bits == 32 ? 108 : 40;
		var colours = bits switch { 8 => 4, 1 => 2, _ => 0 };
		var row = ((Width * bits) + 31) / 32 * 4;
		var start = 14 + header + (colours * 4);
		var file = new byte[start + (row * Height)];
		var span = file.AsSpan();

		"BM"u8.CopyTo(span);
		BinaryPrimitives.WriteInt32LittleEndian(span[2..], file.Length);
		BinaryPrimitives.WriteInt32LittleEndian(span[10..], start);
		BinaryPrimitives.WriteInt32LittleEndian(span[14..], header);
		BinaryPrimitives.WriteInt32LittleEndian(span[18..], Width);
		BinaryPrimitives.WriteInt32LittleEndian(span[22..], topDown ? -Height : Height);
		BinaryPrimitives.WriteInt16LittleEndian(span[26..], 1);
		BinaryPrimitives.WriteInt16LittleEndian(span[28..], (short)bits);
		if (bits == 32)
		{
			BinaryPrimitives.WriteInt32LittleEndian(span[30..], 3); // BI_BITFIELDS
			BinaryPrimitives.WriteUInt32LittleEndian(span[54..], 0x00FF0000);
			BinaryPrimitives.WriteUInt32LittleEndian(span[58..], 0x0000FF00);
			BinaryPrimitives.WriteUInt32LittleEndian(span[62..], 0x000000FF);
			BinaryPrimitives.WriteUInt32LittleEndian(span[66..], 0xFF000000);
		}

		// The palette and the pixels have blue first.
		for (var i = 0; i < colours; i++)
		{
			var colour = bits == 1 ? (i == 0 ? [0, 0, 0] : Quadrants[3]) : Quadrants[i];
			new byte[] { colour[2], colour[1], colour[0], 0 }.CopyTo(span[(14 + header + (i * 4))..]);
		}

		for (var y = 0; y < Height; y++)
		{
			var line = span.Slice(start + ((topDown ? y : Height - 1 - y) * row), row);
			for (var x = 0; x < Width; x++)
			{
				var quadrant = (y < Height / 2 ? 0 : 2) + (x < Width / 2 ? 0 : 1);
				var colour = Quadrants[quadrant];
				if (bits == 8)
					line[x] = (byte)quadrant;
				else if (bits == 1)
					line[x / 8] |= (byte)(quadrant is 1 or 2 ? 0x80 >> (x % 8) : 0);
				else
				{
					var at = x * bits / 8;
					(line[at], line[at + 1], line[at + 2]) = (colour[2], colour[1], colour[0]);
					if (bits == 32) line[at + 3] = 255;
				}
			}
		}

		return file;
	}

	#endregion
}
