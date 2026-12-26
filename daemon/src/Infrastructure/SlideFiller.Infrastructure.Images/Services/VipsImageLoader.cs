/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Images
 * File: VipsImageLoader.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Drawing;
using NetVips;
using SlideFiller.Application.Images.Ports;
using SlideFiller.Domain.Images;
using SlideFiller.Infrastructure.Images.Adapters;
using Image = SlideFiller.Domain.Images.Image;
using NetVipsEnums = NetVips.Enums;
using NetVipsImage = NetVips.Image;

namespace SlideFiller.Infrastructure.Images.Services;

internal sealed class VipsImageLoader : IImageLoader
{
	private const string Profile = "icc-profile-data";

	public Image Open(string path)
	{
		// Cut off pixels are an error, not grey ones.
		using var source = Library.Read(path, NetVipsEnums.FailOn.Truncated);
		using var upright = source.Autorot();
		return new VipsImage(ToStandard(upright));
	}

	public ImageMetadata GetMetadata(string path)
	{
		using var img = Library.Read(path); // NetVips lazy-loading
		return new ImageMetadata(new Size(img.Width, img.Height), img.Bands);
	}

	public bool TryGetMetadata(string path, out ImageMetadata metadata)
	{
		try
		{
			metadata = GetMetadata(path);
			return true;
		}
		catch (Exception ex) when (!IImageLoader.IsBroken(ex))
		{
			metadata = default;
			return false;
		}
	}

	// 8-bit sRGB, or grey without a profile. The operations are lazy: the file is decoded once, when pixels are read.
	private static NetVipsImage ToStandard(NetVipsImage image)
	{
		if (image.Contains(Profile))
			try
			{
				return image.IccTransform("srgb", embedded: true, depth: 8);
			}
			catch (VipsException)
			{
				// A broken profile: the colours are read by what the file says they are.
			}

		var grey = image.Interpretation is NetVipsEnums.Interpretation.Bw or NetVipsEnums.Interpretation.Grey16;
		return image.Colourspace(grey ? NetVipsEnums.Interpretation.Bw : NetVipsEnums.Interpretation.Srgb);
	}

	// Set up with the first picture and not with the loader: the daemon has to start without the library, too.
	private static class Library
	{
		static Library()
		{
			// The cache of the library keeps the files of closed pictures open, and Windows cannot move or delete those.
			Cache.Max = 0;
		}

		// What the file holds decides, not its name.
		public static NetVipsImage Read(string path, NetVipsEnums.FailOn? failOn = null)
		{
			var image = NetVipsImage.NewFromFile(path, failOn: failOn);
			var format = (string)image.Get("vips-loader");
			var moves = format.StartsWith("gif", StringComparison.Ordinal)
			            || (format.StartsWith("webp", StringComparison.Ordinal)
			                && image.Contains("n-pages") && (int)image.Get("n-pages") > 1);
			if (!moves) return image;

			image.Dispose();
			throw new VipsException("Formats of moving pictures are not accepted.");
		}
	}
}
