/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Images
 * File: ImageIoHeic.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Drawing;
using System.Runtime.InteropServices;
using System.Runtime.Versioning;
using System.Text;
using Microsoft.Win32.SafeHandles;
using SlideFiller.Domain.Images;
using NetVipsEnums = NetVips.Enums;
using NetVipsImage = NetVips.Image;

namespace SlideFiller.Infrastructure.Images.Adapters;

/// <summary>
///     Decodes a still HEIC with ImageIO and CoreGraphics of macOS. ImageMagick has no build for Intel Macs.
/// </summary>
[SupportedOSPlatform("macos")]
internal static partial class ImageIoHeic
{
	private const string CoreFoundation = "/System/Library/Frameworks/CoreFoundation.framework/CoreFoundation";
	private const string CoreGraphics = "/System/Library/Frameworks/CoreGraphics.framework/CoreGraphics";
	private const string ImageIo = "/System/Library/Frameworks/ImageIO.framework/ImageIO";

	// CGImageAlphaInfo: red first, then alpha or a byte that is not used.
	private const uint PremultipliedLast = 1;
	private const uint NoneSkipLast = 5;

	public static ImageMetadata ReadHeader(string path)
	{
		using var source = OpenSource(path, out var index);
		using var properties = Valid(CGImageSourceCopyPropertiesAtIndex(source, index, 0));
		var size = new Size(Number(properties, "kCGImagePropertyPixelWidth") ?? 0,
			Number(properties, "kCGImagePropertyPixelHeight") ?? 0);
		// The size is that of the stored picture: from orientation 5 on it is shown on its side.
		if (Number(properties, "kCGImagePropertyOrientation") >= 5) size = new Size(size.Height, size.Width);
		return new ImageMetadata(size, HasAlpha(properties) ? 4 : 3);
	}

	/// <summary>The upright pixels in sRGB.</summary>
	public static unsafe NetVipsImage Decode(string path)
	{
		using var source = OpenSource(path, out var index);
		using var properties = Valid(CGImageSourceCopyPropertiesAtIndex(source, index, 0));
		var alpha = HasAlpha(properties);

		// A "thumbnail" with no largest size is the whole picture, and only this way the transform of the file is applied.
		var yes = Constant(CoreFoundation, "kCFBooleanTrue");
		using var options = Valid(CFDictionaryCreate(0,
			[
				Constant(ImageIo, "kCGImageSourceCreateThumbnailFromImageAlways"),
				Constant(ImageIo, "kCGImageSourceCreateThumbnailWithTransform")
			],
			[yes, yes], 2,
			Symbol(CoreFoundation, "kCFTypeDictionaryKeyCallBacks"),
			Symbol(CoreFoundation, "kCFTypeDictionaryValueCallBacks")));
		using var image = Valid(CGImageSourceCreateThumbnailAtIndex(source, index, options));

		var size = new Size((int)CGImageGetWidth(image), (int)CGImageGetHeight(image));
		PictureHeader.CheckSize(size);
		var pixels = new byte[size.Width * size.Height * 4];
		using var space = Valid(CGColorSpaceCreateWithName(Constant(CoreGraphics, "kCGColorSpaceSRGB")));
		fixed (byte* data = pixels)
		{
			// The context writes into the array, so it is released before the array may move again.
			using var context = Valid(CGBitmapContextCreate(data, (nuint)size.Width, (nuint)size.Height, 8,
				(nuint)size.Width * 4, space, alpha ? PremultipliedLast : NoneSkipLast));
			CGContextDrawImage(context, new Area(0, 0, size.Width, size.Height), image);
		}

		using var drawn = pixels.ToVipsImage(size.Width, size.Height, 4);
		if (!alpha) return drawn.ExtractBand(0, 3);

		using var straight = drawn.Unpremultiply();
		using var rounded = straight.Rint();
		return rounded.Cast(NetVipsEnums.BandFormat.Uchar);
	}

	private static CoreObject OpenSource(string path, out nuint index)
	{
		var name = Encoding.UTF8.GetBytes(path);
		using var url = Valid(CFURLCreateFromFileSystemRepresentation(0, name, name.Length, 0));
		var source = Valid(CGImageSourceCreateWithURL(url, 0));
		index = CGImageSourceGetPrimaryImageIndex(source);
		// 0 is kCGImageStatusComplete.
		if (CGImageSourceGetStatusAtIndex(source, index) == 0) return source;

		source.Dispose();
		throw new InvalidDataException("The HEIC is incomplete or broken.");
	}

	private static int? Number(CoreObject properties, string key)
	{
		var number = CFDictionaryGetValue(properties, Constant(ImageIo, key));
		// 3 is kCFNumberSInt32Type.
		return number != 0 && CFNumberGetValue(number, 3, out var value) != 0 ? value : null;
	}

	private static bool HasAlpha(CoreObject properties)
	{
		return CFDictionaryGetValue(properties, Constant(ImageIo, "kCGImagePropertyHasAlpha"))
		       == Constant(CoreFoundation, "kCFBooleanTrue");
	}

	private static CoreObject Valid(CoreObject created)
	{
		return !created.IsInvalid ? created : throw new InvalidDataException("The HEIC cannot be decoded.");
	}

	// The address of a global of a framework, and the reference such a global holds.
	private static nint Symbol(string framework, string name)
	{
		return NativeLibrary.GetExport(NativeLibrary.Load(framework), name);
	}

	private static nint Constant(string framework, string name)
	{
		return Marshal.ReadIntPtr(Symbol(framework, name));
	}

	#region Frameworks

	/// <summary>A CoreFoundation object that was created or copied, so it is released here.</summary>
	internal sealed class CoreObject() : SafeHandleZeroOrMinusOneIsInvalid(true)
	{
		protected override bool ReleaseHandle()
		{
			CFRelease(handle);
			return true;
		}
	}

	// CGRect, whose four numbers are doubles on every Mac that .NET runs on.
	[StructLayout(LayoutKind.Sequential)]
	private readonly record struct Area(double X, double Y, double Width, double Height);

	[LibraryImport(CoreFoundation)]
	private static partial void CFRelease(nint cf);

	[LibraryImport(CoreFoundation)]
	private static partial CoreObject CFURLCreateFromFileSystemRepresentation(nint allocator, byte[] buffer,
		nint length, byte isDirectory);

	[LibraryImport(CoreFoundation)]
	private static partial CoreObject CFDictionaryCreate(nint allocator, nint[] keys, nint[] values, nint count,
		nint keyCallBacks, nint valueCallBacks);

	[LibraryImport(CoreFoundation)]
	private static partial nint CFDictionaryGetValue(CoreObject dictionary, nint key);

	[LibraryImport(CoreFoundation)]
	private static partial byte CFNumberGetValue(nint number, nint type, out int value);

	[LibraryImport(ImageIo)]
	private static partial CoreObject CGImageSourceCreateWithURL(CoreObject url, nint options);

	[LibraryImport(ImageIo)]
	private static partial nuint CGImageSourceGetPrimaryImageIndex(CoreObject source);

	[LibraryImport(ImageIo)]
	private static partial int CGImageSourceGetStatusAtIndex(CoreObject source, nuint index);

	[LibraryImport(ImageIo)]
	private static partial CoreObject CGImageSourceCopyPropertiesAtIndex(CoreObject source, nuint index,
		nint options);

	[LibraryImport(ImageIo)]
	private static partial CoreObject CGImageSourceCreateThumbnailAtIndex(CoreObject source, nuint index,
		CoreObject options);

	[LibraryImport(CoreGraphics)]
	private static partial nuint CGImageGetWidth(CoreObject image);

	[LibraryImport(CoreGraphics)]
	private static partial nuint CGImageGetHeight(CoreObject image);

	[LibraryImport(CoreGraphics)]
	private static partial CoreObject CGColorSpaceCreateWithName(nint name);

	[LibraryImport(CoreGraphics)]
	private static unsafe partial CoreObject CGBitmapContextCreate(byte* data, nuint width, nuint height,
		nuint bitsPerComponent, nuint bytesPerRow, CoreObject space, uint bitmapInfo);

	[LibraryImport(CoreGraphics)]
	private static partial void CGContextDrawImage(CoreObject context, Area area, CoreObject image);

	#endregion
}
