/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Images
 * File: MagickHeic.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Drawing;
using ImageMagick;
using ImageMagick.Configuration;
using NetVips;
using SlideFiller.Domain.Images;
using NetVipsImage = NetVips.Image;

namespace SlideFiller.Infrastructure.Images.Adapters;

/// <summary>Decodes a still HEIC with ImageMagick, on Windows and Linux.</summary>
internal static class MagickHeic
{
	// Set up with the first HEIC: the daemon has to start without the library, too.
	static MagickHeic()
	{
		// The files come from anywhere: nothing but reading HEIC is allowed.
		var configuration = ConfigurationFiles.Default;
		configuration.Policy.Data = """
		                            <policymap>
		                              <policy domain="delegate" rights="none" pattern="*"/>
		                              <policy domain="coder" rights="none" pattern="*"/>
		                              <policy domain="coder" rights="read" pattern="HEIC"/>
		                            </policymap>
		                            """;
		MagickNET.Initialize(configuration);
		ResourceLimits.Thread = 1;
		ResourceLimits.Width = PictureHeader.MaxSide;
		ResourceLimits.Height = PictureHeader.MaxSide;
	}

	// The format is forced, and the file is handed over as a stream: a name can mean something to the library.
	private static MagickReadSettings Settings => new() { Format = MagickFormat.Heic, FrameIndex = 0, FrameCount = 1 };

	public static ImageMetadata ReadHeader(string path)
	{
		using var file = File.OpenRead(path);
		using var image = new MagickImage();
		image.Ping(file, Settings);
		return new ImageMetadata(new Size((int)image.Width, (int)image.Height), image.HasAlpha ? 4 : 3);
	}

	/// <summary>The upright pixels, with the colour profile of the file.</summary>
	public static NetVipsImage Decode(string path)
	{
		using var file = File.OpenRead(path);
		using var image = new MagickImage(file, Settings);
		var bands = image.HasAlpha ? 4 : 3;
		using var pixels = image.GetPixels();
		var decoded = pixels.ToByteArray(bands == 4 ? PixelMapping.RGBA : PixelMapping.RGB)!
			.ToVipsImage((int)image.Width, (int)image.Height, bands);
		if (image.GetColorProfile()?.ToByteArray() is not { } profile) return decoded;

		using (decoded)
		{
			return decoded.Mutate(m => m.Set(GValue.BlobType, "icc-profile-data", profile));
		}
	}
}
