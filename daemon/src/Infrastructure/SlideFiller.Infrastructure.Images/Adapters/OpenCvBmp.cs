/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Images
 * File: OpenCvBmp.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using OpenCvSharp;
using NetVipsImage = NetVips.Image;

namespace SlideFiller.Infrastructure.Images.Adapters;

/// <summary>Decodes a BMP with OpenCV: libvips has no reader of its own for it.</summary>
internal static class OpenCvBmp
{
	public static NetVipsImage Decode(string path)
	{
		using var decoded = Cv2.ImDecode(File.ReadAllBytes(path), ImreadModes.Unchanged);
		if (decoded.Empty()) throw new InvalidDataException("The BMP cannot be decoded.");

		// OpenCV has blue first.
		var bands = decoded.Channels();
		if (bands > 1)
			Cv2.CvtColor(decoded, decoded,
				bands == 4 ? ColorConversionCodes.BGRA2RGBA : ColorConversionCodes.BGR2RGB);
		using var flat = decoded.Reshape(1);
		flat.GetArray(out byte[] pixels);
		return pixels.ToVipsImage(decoded.Cols, decoded.Rows, bands);
	}
}
