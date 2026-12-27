/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Generation
 * File: TemplateNames.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using SlideFiller.Domain.Generation.Recipes;
using SlideFiller.Shared;

namespace SlideFiller.Application.Generation.Logic;

/// <summary>What the template slides of a run are and what they are called.</summary>
internal static class TemplateNames
{
	/// <summary>What tells one template slide from another: the file, compared like other paths, and the slide.</summary>
	public static (string Path, int Slide) Key(PresentationSource template)
	{
		return (template.Presentation.Path.ToUpperInvariant(), template.Slide.Index);
	}

	/// <summary>
	///     The name of the template of each entry: its file name, with the number of the slide when the run uses several of
	///     that file, and equal names told apart by a number in the order of the entries.
	/// </summary>
	public static IReadOnlyList<string> Of(IReadOnlyList<PresentationSource> templates)
	{
		var distinct = templates.DistinctBy(Key).ToList();
		var slides = distinct.CountBy(template => Key(template).Path).ToDictionary();
		var names = Naming.Unique(
		[
			.. distinct.Select(template =>
			{
				var stem = Path.GetFileNameWithoutExtension(template.Presentation.Path).Normalize();
				return slides[Key(template).Path] > 1 ? $"{stem} - slide {template.Slide.Index}" : stem;
			})
		]);
		var byKey = distinct.Select(Key).Zip(names).ToDictionary(pair => pair.First, pair => pair.Second);

		return [.. templates.Select(template => byKey[Key(template)])];
	}
}
