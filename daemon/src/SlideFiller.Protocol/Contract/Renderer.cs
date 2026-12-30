/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Protocol
 * File: Renderer.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Text.Json.Serialization;

namespace SlideFiller.Protocol.Contract;

/// <summary>A line that the app writes to a renderer.</summary>
[JsonPolymorphic(TypeDiscriminatorPropertyName = "type")]
[JsonDerivedType(typeof(NeedSlides), "need")]
[JsonDerivedType(typeof(DropSlides), "drop")]
[JsonDerivedType(typeof(CloseRenderer), "close")]
public abstract record RendererCommand;

/// <summary>Slides whose pictures are wanted.</summary>
/// <param name="Slides">The slides, from 1, the most urgent first.</param>
/// <param name="First">Whether they go before the slides that only wait in reserve.</param>
public sealed record NeedSlides(IReadOnlyList<int> Slides, bool First) : RendererCommand;

/// <summary>Slides that are not wanted any more. There is no answer.</summary>
/// <param name="Slides">The slides, from 1.</param>
public sealed record DropSlides(IReadOnlyList<int> Slides) : RendererCommand;

/// <summary>The end of the renderer.</summary>
public sealed record CloseRenderer : RendererCommand;

/// <summary>A line that a renderer writes to the app.</summary>
[JsonPolymorphic(TypeDiscriminatorPropertyName = "type")]
[JsonDerivedType(typeof(SlideDrawn), "drawn")]
[JsonDerivedType(typeof(SlideFailed), "failed")]
public abstract record RendererReply;

/// <summary>The picture of a slide is there.</summary>
/// <param name="Slide">The slide, from 1.</param>
/// <param name="Path">The PNG file.</param>
public sealed record SlideDrawn(int Slide, string Path) : RendererReply;

/// <summary>A slide cannot be drawn, or, without a slide, the file cannot be opened and the renderer ends.</summary>
/// <param name="Problem">Why.</param>
public sealed record SlideFailed(Problem Problem) : RendererReply
{
	/// <summary>The slide, from 1; <see langword="null" /> for the whole file.</summary>
	[JsonPropertyOrder(-1)]
	[JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
	public int? Slide { get; init; }
}
