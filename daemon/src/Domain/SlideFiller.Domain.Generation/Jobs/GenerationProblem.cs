/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Domain.Generation
 * File: GenerationProblem.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using SlideFiller.Shared;

namespace SlideFiller.Domain.Generation.Jobs;

/// <summary>What is wrong with a whole run, before any of its worksheets.</summary>
public abstract record GenerationProblem : Problem
{
	/// <summary>The run has no name.</summary>
	public sealed record NameMissing : GenerationProblem
	{
		/// <inheritdoc />
		public override string Message => "The run has no name.";
	}

	/// <summary>One template slide is in two mappings.</summary>
	/// <param name="Path">The path of the presentation.</param>
	/// <param name="Slide">The number of the slide, from 1.</param>
	public sealed record TemplateRepeated(string Path, int Slide) : GenerationProblem
	{
		/// <inheritdoc />
		public override string Message => $"Slide {Slide} of '{Path}' is chosen twice.";
	}

	/// <summary>Another run has this name, or one that gives the same folder.</summary>
	/// <param name="Name">The name that was asked for.</param>
	public sealed record NameTaken(string Name) : GenerationProblem
	{
		/// <inheritdoc />
		public override string Message => $"Another run is called '{Name}'.";
	}
}
