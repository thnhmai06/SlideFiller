/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Documents
 * File: MustacheEngine.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Text;
using System.Text.RegularExpressions;
using Microsoft.Extensions.Logging;
using SlideFiller.Application.Documents.Ports;

namespace SlideFiller.Infrastructure.Documents.Services;

/// <summary>
///     Replaces mustache-style placeholders in text. Every value is plain text: it is shown as it is written, and a
///     block only asks whether it is blank.
/// </summary>
/// <remarks>
///     <para>Supported Template Syntax:</para>
///     <list type="bullet">
///         <item>Value: {{{key}}}, {{key}} or {{&amp;key}}</item>
///         <item>Block shown once when the value is not blank: {{#key}}...{{/key}}</item>
///         <item>Block shown when the value is blank: {{^key}}...{{/key}}</item>
///         <item>Value of the innermost block: {{{.}}}</item>
///         <item>Comments: {{!comment}}</item>
///     </list>
///     <para>Partials and a change of the braces are not supported: such a tag stays as it is written.</para>
/// </remarks>
internal sealed partial class MustacheEngine(ILogger<MustacheEngine>? logger = null) : ITemplateEngine
{
	/// <inheritdoc />
	public IReadOnlySet<string> ScanPlaceholders(string templateText)
	{
		if (string.IsNullOrWhiteSpace(templateText)) return new HashSet<string>();

		logger?.LogDebug("Scanning template text for mustache placeholders");

		var keys = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
		foreach (Match tag in AnyTag().Matches(templateText))
		{
			if (tag.Groups["kind"].Value is "!" or "/" or ">" or "=") continue;

			if (KeyOf(tag) is { } key) keys.Add(key);
		}

		if (keys.Count > 0)
			logger?.LogDebug("Found {Count} unique placeholders in template text: {Keys}",
				keys.Count, string.Join(", ", keys));

		return keys;
	}

	/// <inheritdoc />
	public IReadOnlySet<string> ScanShown(string templateText)
	{
		var keys = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
		var depth = 0;
		foreach (Match tag in AnyTag().Matches(templateText))
		{
			var kind = tag.Groups["kind"].Value;
			if (kind is "#" or "^") depth++;
			else if (kind == "/") depth--;
			else if (depth <= 0 && kind is "" or "&" && KeyOf(tag) is { } key) keys.Add(key);
		}

		return keys;
	}

	/// <inheritdoc />
	public IReadOnlySet<string> ScanMissed(string templateText, IReadOnlyDictionary<string, string> resolvedValue)
	{
		return Fill(templateText, resolvedValue)?.Missed ?? new HashSet<string>();
	}

	/// <inheritdoc />
	public string Render(string templateText, IReadOnlyDictionary<string, string> resolvedValue)
	{
		if (string.IsNullOrWhiteSpace(templateText)) return templateText;

		logger?.LogDebug("Attempting text replacement with {Count} values", resolvedValue.Count);

		if (Fill(templateText, resolvedValue) is not { } filled)
		{
			logger?.LogDebug("The template text is not well formed and stays as it is written");
			return templateText;
		}

		logger?.LogDebug(filled.Text == templateText
			? "Rendering produced no changes"
			: "Successfully rendered template text");

		return filled.Text;
	}

	// The text with its values and the names that leave a gap in it. Null when a block and its end do not match.
	private static (string Text, HashSet<string> Missed)? Fill(string templateText,
		IReadOnlyDictionary<string, string> resolvedValue)
	{
		var values = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
		foreach (var (name, value) in resolvedValue) values[name] = value;

		var text = new StringBuilder();
		var missed = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
		var blocks = new Stack<Block>();
		var isShown = true;
		var position = 0;
		foreach (Match tag in AnyTag().Matches(templateText))
		{
			if (isShown) text.Append(templateText, position, tag.Index - position);
			position = tag.Index + tag.Length;

			var name = NameOf(tag);
			var value = name == "." && blocks.TryPeek(out var inner) ? inner.Value : values.GetValueOrDefault(name, "");
			var isBlank = string.IsNullOrWhiteSpace(value);
			switch (tag.Groups["kind"].Value)
			{
				case "#":
				case "^":
					blocks.Push(new Block(name, value, isShown));
					isShown &= isBlank == (tag.Groups["kind"].Value == "^");
					break;
				case "/":
					if (!blocks.TryPop(out var block) || !name.Equals(block.Name, StringComparison.OrdinalIgnoreCase))
						return null;
					isShown = block.IsAroundShown;
					break;
				case "" or "&" when isShown:
					text.Append(value);
					if (isBlank && values.ContainsKey(name)) missed.Add(name);
					break;
				case ">" or "=" when isShown:
					text.Append(tag.Value);
					break;
			}
		}

		if (blocks.Count > 0) return null;

		text.Append(templateText, position, templateText.Length - position);
		return (text.ToString(), missed);
	}

	// A name cannot span lines, as no column has such a one.
	private static string? KeyOf(Match tag)
	{
		var key = NameOf(tag);
		return key.Length > 0 && key != "." && !key.Any(char.IsControl) ? key : null;
	}

	private static string NameOf(Match tag)
	{
		return tag.Groups["name"].Value.Trim();
	}

	// What stands in three braces is a name also when it starts with a sign, unless it is a comment. A comment may hold
	// single braces.
	// The blanks around a name belong to its group and are trimmed after: several ways to divide them would make braces
	// that never close take time that grows with the cube of the text.
	[GeneratedRegex(
		@"\{\{(?<raw>\{)?(?>\s*)(?:(?<kind>!)(?>(?:[^{}]|\{(?!\{)|\}(?!\}))*)|(?(raw)|(?<kind>[#^/&>=]?))(?<name>(?>[^{}]*)))(?(raw)\})\}\}")]
	private static partial Regex AnyTag();

	private readonly record struct Block(string Name, string Value, bool IsAroundShown);
}
