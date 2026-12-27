/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Domain.Generation
 * File: PictureProblem.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using SlideFiller.Shared;

namespace SlideFiller.Domain.Generation.Pictures;

/// <summary>Why a source gave no picture. The source itself is not named: these go into the log, which holds no cell.</summary>
/// <param name="Column">The column the source came from, or <see langword="null" /> for the fallback picture.</param>
public abstract record PictureProblem(string? Column) : Problem
{
	/// <summary>The link or the local file cannot be reached.</summary>
	/// <param name="Column">The column the source came from, or <see langword="null" /> for the fallback picture.</param>
	/// <param name="Status">The HTTP status, when the server answered.</param>
	public sealed record LinkUnreachable(string? Column, int? Status = null) : PictureProblem(Column)
	{
		/// <inheritdoc />
		public override string Message => Status is { } status
			? $"The link cannot be reached (HTTP {status})."
			: "The link or the file cannot be reached.";
	}

	/// <summary>What is there is not a picture.</summary>
	/// <param name="Column">The column the source came from, or <see langword="null" /> for the fallback picture.</param>
	public sealed record NotAPicture(string? Column) : PictureProblem(Column)
	{
		/// <inheritdoc />
		public override string Message => "What is there is not a picture.";
	}

	/// <summary>The picture is larger than the download limit.</summary>
	/// <param name="Column">The column the source came from, or <see langword="null" /> for the fallback picture.</param>
	public sealed record TooLarge(string? Column) : PictureProblem(Column)
	{
		/// <inheritdoc />
		public override string Message => "The picture is larger than the download limit.";
	}

	/// <summary>A local path that is not absolute.</summary>
	/// <param name="Column">The column the source came from, or <see langword="null" /> for the fallback picture.</param>
	public sealed record PathNotFull(string? Column) : PictureProblem(Column)
	{
		/// <inheritdoc />
		public override string Message => "The path is not a full one.";
	}

	/// <summary>None of the crops works on the picture.</summary>
	/// <param name="Column">The column the source came from, or <see langword="null" /> for the fallback picture.</param>
	public sealed record CropFailed(string? Column) : PictureProblem(Column)
	{
		/// <inheritdoc />
		public override string Message => "No crop works on the picture.";
	}

	/// <summary>The app failed while it worked on the picture, which itself may be fine.</summary>
	/// <param name="Column">The column the source came from, or <see langword="null" /> for the fallback picture.</param>
	public sealed record ProcessingFailed(string? Column) : PictureProblem(Column)
	{
		/// <inheritdoc />
		public override string Message => "The app failed while it worked on the picture.";
	}
}

/// <summary>The fallback picture does not exist.</summary>
/// <param name="Path">The path of the fallback picture.</param>
public sealed record FallbackNotFound(string Path) : Problem
{
	/// <inheritdoc />
	public override string Message => $"The fallback picture '{Path}' does not exist.";
}