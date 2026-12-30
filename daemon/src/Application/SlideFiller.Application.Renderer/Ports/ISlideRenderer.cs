/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Renderer
 * File: ISlideRenderer.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using SlideFiller.Shared;

namespace SlideFiller.Application.Renderer.Ports;

/// <summary>The pictures of the slides of one presentation file.</summary>
public interface ISlideRenderer
{
	/// <summary>Gets the stored picture of a slide, without opening the file.</summary>
	/// <param name="slide">The slide, from 1.</param>
	/// <returns>The PNG file, or <see langword="null" /> when the slide is not drawn yet.</returns>
	public string? Find(int slide);

	/// <summary>Opens the presentation once more, for one slide at a time.</summary>
	/// <returns>The open presentation, or why the file cannot be opened.</returns>
	public Result<IOpenSlides> Open();
}

/// <summary>One open presentation. It draws one slide at a time.</summary>
public interface IOpenSlides : IDisposable
{
	/// <summary>Draws a slide and stores its picture.</summary>
	/// <param name="slide">The slide, from 1.</param>
	/// <returns>The PNG file, or why the slide cannot be drawn.</returns>
	public Result<string> Draw(int slide);
}
