/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Renderer
 * File: SlideAnswer.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using SlideFiller.Shared;

namespace SlideFiller.Application.Renderer.Models;

/// <summary>The picture of a slide, or why there is none.</summary>
/// <param name="Slide">The slide, from 1; <see langword="null" /> when the whole file cannot be opened.</param>
/// <param name="Picture">The PNG file, or the problem.</param>
public sealed record SlideAnswer(int? Slide, Result<string> Picture);
