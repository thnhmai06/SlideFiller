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

using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.Extensions.Logging;
using SlideFiller.Application.Documents.Ports;
using Stubble.Core;
using Stubble.Core.Builders;
using Stubble.Core.Exceptions;

namespace SlideFiller.Infrastructure.Documents.Services;

/// <summary>
///     Replaces mustache-style placeholders in text using the Stubble template engine
///     with intelligent context-aware data parsing.
/// </summary>
/// <remarks>
///     <para>Supported Template Syntax:</para>
///     <list type="bullet">
///         <item>Simple replacement: {{key}}</item>
///         <item>Raw output (no encoding): {{{key}}} or {{&amp;key}}</item>
///         <item>Sections: {{#key}}...{{/key}}</item>
///         <item>Inverted sections: {{^key}}...{{/key}}</item>
///         <item>Partials: {{>key}}</item>
///         <item>Comments: {{!comment}}</item>
///     </list>
///     <para>A value used in a section or with property access is parsed; any other stays as written:</para>
///     <list type="bullet">
///         <item>Excel arrays: {v1, v2, v3} → List of strings</item>
///         <item>JSON objects: {{...}} with colons → Parsed JSON structure</item>
///         <item>Comma-separated: v1,v2,v3 → List of strings</item>
///     </list>
/// </remarks>
internal sealed partial class MustacheEngine(ILogger<MustacheEngine>? logger = null) : ITemplateEngine
{
	private static readonly StubbleVisitorRenderer Renderer = new StubbleBuilder()
		.Configure(settings => settings.SetEncodingFunction(value => value))
		.Build();

	/// <inheritdoc />
	public IReadOnlySet<string> ScanPlaceholders(string templateText)
	{
		if (string.IsNullOrWhiteSpace(templateText)) return new HashSet<string>();

		logger?.LogDebug("Scanning template text for mustache placeholders");

		var keys = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
		foreach (Match tag in AnyTag().Matches(templateText))
		{
			if (tag.Groups["kind"].Value is "!" or "/" or "=") continue;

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
		var missed = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
		if (BraceChange().IsMatch(templateText)) return missed;

		var data = Parse(templateText, resolvedValue);
		var probes = new List<string>();
		// A block that is shown only without the value: it is looked up as the tag would be, also in the item of a list.
		var probed = AnyTag().Replace(templateText, tag =>
		{
			if (tag.Groups["kind"].Value is not ("" or "&") || KeyOf(tag) is not { } key ||
			    !data.TryGetValue(key, out var value) || value is not "") return tag.Value;

			probes.Add(key);
			return $"{{{{^{NameOf(tag)}}}}}{Marker(probes.Count - 1)}{{{{/{NameOf(tag)}}}}}";
		});
		if (probes.Count == 0) return missed;

		try
		{
			var rendered = Renderer.Render(probed, data);
			for (var i = 0; i < probes.Count; i++)
				if (rendered.Contains(Marker(i), StringComparison.Ordinal)) missed.Add(probes[i]);
		}
		catch (Exception exception) when (exception is StubbleException or IndexOutOfRangeException)
		{
			// Such a text stays as it is written.
		}

		return missed;
	}

	// The value of a nested property comes from its first part. A name cannot span lines, as no column has such a one.
	private static string? KeyOf(Match tag)
	{
		var key = NameOf(tag).Split('.')[0].Trim();
		return key.Length > 0 && !key.Any(char.IsControl) ? key : null;
	}

	/// <inheritdoc />
	public string Render(string templateText, IReadOnlyDictionary<string, string> resolvedValue)
	{
		if (string.IsNullOrWhiteSpace(templateText) || resolvedValue.Count == 0)
			return templateText;
		// Stubble never comes back from a change of the braces that is not complete, such as "{{=x}}".
		if (BraceChange().IsMatch(templateText)) return templateText;

		logger?.LogDebug("Attempting text replacement with {Count} values", resolvedValue.Count);

		var data = Parse(templateText, resolvedValue);

		// Render the template, with the tags that have no value set aside so that they stay as written
		var unbound = new List<string>();
		string rendered;
		try
		{
			rendered = Renderer.Render(SetAside(templateText, data, unbound), data);
		}
		catch (Exception exception) when (exception is StubbleException or IndexOutOfRangeException)
		{
			// A section without its end, or braces at the end of the text: a slip in one box must not cost the whole file.
			logger?.LogDebug("The template text is not well formed and stays as it is written");
			return templateText;
		}

		for (var i = 0; i < unbound.Count; i++) rendered = rendered.Replace(Marker(i), unbound[i]);

		logger?.LogDebug(rendered == templateText
			? "Rendering produced no changes"
			: "Successfully rendered template text");

		return rendered;
	}

	// The values by name, those used in sections or with property access parsed.
	private static Dictionary<string, object> Parse(string templateText, IReadOnlyDictionary<string, string> resolvedValue)
	{
		var complexKeys = GetComplexKeys(templateText);
		var data = new Dictionary<string, object>(StringComparer.OrdinalIgnoreCase);
		foreach (var (key, value) in resolvedValue) data[key] = SmartParse(value, complexKeys.Contains(key));
		return data;
	}

	/// <summary>
	///     Identifies keys used in complex Mustache contexts (sections or property access).
	/// </summary>
	/// <remarks>
	///     Complex keys are those used with:
	///     - Section tags: {{#key}} or {{^key}}
	///     - Property access: {{obj.prop}}
	///     These keys need to be parsed into objects or arrays rather than simple strings.
	/// </remarks>
	// Only tags outside every section: inside one, a name may belong to the item the section is at.
	private static string SetAside(string template, Dictionary<string, object> data, List<string> unbound)
	{
		var depth = 0;
		return AnyTag().Replace(template, tag =>
		{
			var kind = tag.Groups["kind"].Value;
			var name = NameOf(tag);
			if (kind is "#" or "^") depth++;
			else if (kind == "/") depth--;
			else if (depth <= 0 && kind is "" or "&" && name != "." && !data.ContainsKey(name)
			         && !data.ContainsKey(name.Split('.')[0]))
			{
				unbound.Add(tag.Value);
				return Marker(unbound.Count - 1);
			}

			return tag.Value;
		});
	}

	// Private use characters, which no text on a slide holds.
	private static string Marker(int index)
	{
		return $"\uE000{index}\uE001";
	}

	private static HashSet<string> GetComplexKeys(string template)
	{
		var complexKeys = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
		foreach (Match tag in AnyTag().Matches(template))
		{
			var kind = tag.Groups["kind"].Value;
			var name = NameOf(tag);
			if (kind is "#" or "^" || (kind is "" or "&" && name.Contains('.'))) complexKeys.Add(name.Split('.')[0]);
		}

		return complexKeys;
	}

	/// <summary>
	///     Intelligently parses a string value into the appropriate CLR type based on format and context.
	/// </summary>
	/// <param name="value">The string value to parse.</param>
	/// <param name="isComplex">Whether this value is used in complex contexts (affects parsing strategy).</param>
	/// <returns>
	///     The original string for a value that is only shown. For a complex one:
	///     - Excel array ({v1, v2}) → List of string
	///     - JSON object or array → Dictionary of string, object or List of object
	///     - Comma-separated → List of string
	///     - Other → Original string value
	/// </returns>
	private static object SmartParse(string value, bool isComplex)
	{
		// A plain placeholder shows the cell as it is: an object would show the name of its type.
		if (!isComplex || string.IsNullOrWhiteSpace(value)) return value;
		var trimmed = value.Trim();

		// 1. Excel Array Check: {v1, v2} and NO :
		if (trimmed.StartsWith('{') && trimmed.EndsWith('}') && trimmed.Contains(',') && !trimmed.Contains(':'))
		{
			var inner = trimmed.Substring(1, trimmed.Length - 2);
			return inner.Split(',')
				.Select(s => s.Trim().Trim('"'))
				.ToList();
		}

		// 2. JSON Check: {} with : or []
		if ((trimmed.StartsWith('{') && trimmed.Contains(':')) || trimmed.StartsWith('['))
			try
			{
				using var doc = JsonDocument.Parse(trimmed);
				return JsonToNative(doc.RootElement);
			}
			catch
			{
				// Not valid JSON, fall through
			}

		// 3. Comma-Separated Array Check
		if (trimmed.Contains(',') && !trimmed.Contains(':'))
			return trimmed.Split(',')
				.Select(s => s.Trim())
				.ToList();

		return value;
	}

	/// <summary>
	///     Converts a JsonElement recursively into native CLR types.
	/// </summary>
	private static object JsonToNative(JsonElement element)
	{
		switch (element.ValueKind)
		{
			case JsonValueKind.Object:
				var dict = new Dictionary<string, object>(StringComparer.OrdinalIgnoreCase);
				foreach (var prop in element.EnumerateObject())
					dict[prop.Name] = JsonToNative(prop.Value);
				return dict;
			case JsonValueKind.Array:
				var list = element.EnumerateArray().Select(JsonToNative).ToList();
				return list;
			case JsonValueKind.String: return element.GetString() ?? string.Empty;
			case JsonValueKind.Number: return element.GetRawText();
			case JsonValueKind.True: return true;
			case JsonValueKind.False: return false;
			case JsonValueKind.Null: return string.Empty;
			case JsonValueKind.Undefined:
			default: return element.GetRawText();
		}
	}

	private static string NameOf(Match tag)
	{
		return tag.Groups["name"].Value.Trim();
	}

	// The blanks around a name belong to its group and are trimmed after: several ways to divide them would make braces
	// that never close take time that grows with the cube of the text.
	[GeneratedRegex(@"\{\{(?<raw>\{)?(?>\s*)(?<kind>[#^/&!>=]?)(?<name>(?>[^{}]*))(?(raw)\})\}\}")]
	private static partial Regex AnyTag();

	[GeneratedRegex(@"\{\{\s*=")]
	private static partial Regex BraceChange();
}
