/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: ApplyCopyright
 * File: SourceKind.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Text.Json;
using System.Text.RegularExpressions;

namespace ApplyCopyright;

/// <summary>How the header is written into one kind of source file, and where its project is named.</summary>
internal sealed record SourceKind(
	SourceKind.Comment Style,
	SourceKind.Manifest Project,
	string? Prologue = null)
{
	private const string Year = "2027";
	private const string Author = "Mai Thành (thnhmai06)";
	private const string RepoUrl = "https://github.com/thnhmai06/SlideFiller";

	public const string Solution = "SlideFiller";

	private static readonly Comment Block = new("/*", " *", " */");
	private static readonly Comment Html = new("<!--", " ", "-->");

	private static readonly Manifest CSharp = new("*.csproj", path => Path.GetFileNameWithoutExtension(path));
	private static readonly Manifest Package = new("package.json", PackageName);
	private static readonly Manifest Cargo = new("Cargo.toml", CrateName);

	private static readonly SourceKind Script = new(Block, Package, @"\A#!(?!\[).*\n?");

	private static readonly Dictionary<string, SourceKind> Kinds = new(StringComparer.OrdinalIgnoreCase)
	{
		[".cs"] = new SourceKind(Block, CSharp),
		[".rs"] = new SourceKind(Block, Cargo),
		[".ts"] = Script,
		[".tsx"] = Script,
		[".js"] = Script,
		[".jsx"] = Script,
		[".mjs"] = Script,
		[".cjs"] = Script,
		[".mts"] = Script,
		[".cts"] = Script,
		[".css"] = new SourceKind(Block, Package, "\\A@charset \"[^\"]*\";[ \t]*\r?\n?"),
		[".html"] = new SourceKind(Html, Package, @"\A\s*<!(?i:doctype)[^>]*>[ \t]*\r?\n?")
	};

	private static readonly string Template = LoadTemplate();

	/// <summary>The kind of a file by its extension; <c>null</c> for a file that gets no header.</summary>
	public static SourceKind? Of(string path)
	{
		return Kinds.GetValueOrDefault(Path.GetExtension(path));
	}

	/// <summary>The content with exactly one current header, below what has to stay first.</summary>
	public string Apply(string content, string project, string file)
	{
		var newLine = content.Contains("\r\n", StringComparison.Ordinal) ? "\r\n" : "\n";
		// An earlier header can stand below a line that was added above it.
		content = Regex.Replace(content.TrimStart('\uFEFF'), OwnHeader, "", RegexOptions.Multiline);

		var first = Prologue is null ? "" : Regex.Match(content, Prologue).Value;
		var rest = content[first.Length..].TrimStart();

		if (first.Length > 0 && !first.EndsWith('\n')) first += newLine;
		return first + Header(project, file, newLine) + rest;
	}

	/// <summary>The name in the nearest manifest above a file that has one, up to the root.</summary>
	public string? ProjectOf(string path, string root)
	{
		var top = Path.TrimEndingDirectorySeparator(Path.GetFullPath(root));
		for (var folder = new FileInfo(path).Directory; folder is not null; folder = folder.Parent)
		{
			var name = folder.EnumerateFiles(Project.Pattern)
				.OrderBy(file => file.Name, StringComparer.OrdinalIgnoreCase)
				.Select(file => Project.Name(file.FullName))
				.FirstOrDefault(found => found is not null);
			if (name is not null) return name;
			if (folder.FullName == top) break;
		}

		return null;
	}

	/// <summary>Only a comment of this shape was written by this tool; any other one is left alone.</summary>
	private string OwnHeader
	{
		get
		{
			var empty = Regex.Escape(Style.Prefix.TrimEnd());
			var line = Regex.Escape(Style.Prefix + " ");
			return $@"^{Regex.Escape(Style.Open)}\r?\n{line}Copyright \(C\) \d{{4}} .*\n{empty}\r?\n" +
			       $@"{line}Solution: .*\n{line}Project: .*\n{line}File: .*\n(?:.*\n)*?{Regex.Escape(Style.Close)}[ \t]*(?:\r?\n)*";
		}
	}

	private string Header(string project, string file, string newLine)
	{
		var lines = Template
			.Replace("{year}", Year)
			.Replace("{author}", Author)
			.Replace("{solution}", Solution)
			.Replace("{project}", project)
			.Replace("{file}", file)
			.Replace("{repoUrl}", RepoUrl)
			.ReplaceLineEndings("\n")
			.Split('\n')
			.Select(line => line.Length == 0 ? Style.Prefix.TrimEnd() : $"{Style.Prefix} {line}");

		return string.Join(newLine, [Style.Open, .. lines, Style.Close]) + newLine + newLine;
	}

	private static string LoadTemplate()
	{
		using var stream = typeof(SourceKind).Assembly.GetManifestResourceStream("ApplyCopyright.Copyright.txt")!;
		using var reader = new StreamReader(stream);
		return reader.ReadToEnd().TrimEnd('\r', '\n');
	}

	private static string? PackageName(string path)
	{
		try
		{
			using var json = JsonDocument.Parse(File.ReadAllText(path));
			return json.RootElement is { ValueKind: JsonValueKind.Object } root &&
			       root.TryGetProperty("name", out var name) && name.ValueKind == JsonValueKind.String
				? name.GetString()
				: null;
		}
		catch (JsonException)
		{
			return null;
		}
	}

	private static string? CrateName(string path)
	{
		var name = Regex.Match(File.ReadAllText(path),
			"""^\[package\].*\n(?:(?!\[).*\n)*?name\s*=\s*"([^"]+)"[^\n]*$""", RegexOptions.Multiline);
		return name.Success ? name.Groups[1].Value : null;
	}

	/// <summary>The marks of a comment, and what each of its lines starts with.</summary>
	internal sealed record Comment(string Open, string Prefix, string Close);

	/// <summary>The files that name a project, and how to read the name.</summary>
	internal sealed record Manifest(string Pattern, Func<string, string?> Name);
}
