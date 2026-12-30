/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Renderer
 * File: PreviewFolder.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Globalization;
using SlideFiller.Infrastructure.Storage.Services;
using SlideFiller.Shared;

namespace SlideFiller.Infrastructure.Renderer.Services;

/// <summary>
///     Locates where the pictures of one version of a presentation file are kept:
///     <c>{previews}/{hash of the path}/{last write time}-{hash of the fallback font}</c>. A save or another font gives a
///     new folder, so outdated pictures are never reused. The app empties the previews.
/// </summary>
internal static class PreviewFolder
{
	/// <summary>Gets the folder of one version of the presentation at <paramref name="path" />.</summary>
	/// <param name="path">The presentation file.</param>
	/// <param name="written">The last write time of that version.</param>
	/// <param name="font">The font the pictures fall back to.</param>
	public static string For(string path, DateTime written, string font)
	{
		return Path.Combine(NameAndPaths.PreviewsFolder.FolderPath, Path.GetFullPath(path).HashText(),
			string.Create(CultureInfo.InvariantCulture, $"{written.Ticks}-{font.HashText()}"));
	}
}
