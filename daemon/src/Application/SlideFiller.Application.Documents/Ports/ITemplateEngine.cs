/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Documents
 * File: ITemplateEngine.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

namespace SlideFiller.Application.Documents.Ports;

/// <summary>
///     Represents a service for handling operations related to template-based document generation.
/// </summary>
public interface ITemplateEngine
{
	/// <summary>
	///     Identifies and extracts all unique placeholders within a given template text.
	///     Placeholders are typically marked with specific syntax and are used to dynamically replace content in a template.
	/// </summary>
	/// <param name="templateText">The text content of the template from which to scan and extract placeholders.</param>
	/// <returns>A set of unique placeholder identifiers present within the provided template text.</returns>
	IReadOnlySet<string> ScanPlaceholders(string templateText);

	/// <summary>
	///     Finds the placeholders whose text is always shown: those written outside every block, such as
	///     <c>{{Name}}</c> but not one that is only in <c>{{#Name}}...{{/Name}}</c>.
	/// </summary>
	/// <param name="templateText">The text of the template.</param>
	/// <returns>Their names, compared ignoring case.</returns>
	IReadOnlySet<string> ScanShown(string templateText);

	/// <summary>
	///     Finds the placeholders that leave a gap in the rendered text: their value is blank, and every block around them
	///     is shown.
	/// </summary>
	/// <param name="templateText">The text of the template.</param>
	/// <param name="resolvedValue">The values by placeholder name.</param>
	/// <returns>Their names, compared ignoring case; none for a text that is not well formed.</returns>
	IReadOnlySet<string> ScanMissed(string templateText, IReadOnlyDictionary<string, string> resolvedValue);

	/// <summary>
	///     Renders the provided template text by replacing placeholders with their corresponding resolved values.
	///     The replacement values are supplied through a dictionary where the key is the placeholder name
	///     and the value is the content to replace it with.
	/// </summary>
	/// <param name="templateText">The template text containing placeholders to be replaced.</param>
	/// <param name="resolvedValue">A dictionary containing the mappings of placeholder names to their replacement values.</param>
	/// <returns>
	///     The rendered text. A tag whose name is not in <paramref name="resolvedValue" /> stays as it is written, and a block of
	///     such a name shows its content. A text that is not well formed, such as a block without its end, stays as it is written.
	/// </returns>
	string Render(string templateText, IReadOnlyDictionary<string, string> resolvedValue);
}