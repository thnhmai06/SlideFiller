/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: ApplyCopyright.Tests
 * File: SourceKindTests.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using ApplyCopyright;
using FluentAssertions;
using Xunit;

namespace ApplyCopyright.Tests;

/// <summary>Where the header goes in each kind of source file, and what it names.</summary>
public sealed class SourceKindTests
{
	private static string Apply(string file, string content)
	{
		return SourceKind.Of(file)!.Apply(content, "app", file);
	}

	/// <summary>The header of a file that has no other content.</summary>
	private static string Head(string file)
	{
		return Apply(file, "");
	}

	/// <summary>A block comment goes above the code, and names the project and the file.</summary>
	[Fact]
	public void Apply_Code_PutsHeaderAbove()
	{
		var result = Apply("a.ts", "export {};\n");

		result.Should().StartWith("/*\n * Copyright (C) ").And.Contain(" * Project: app\n * File: a.ts\n *\n")
			.And.EndWith(" */\n\nexport {};\n");
	}

	/// <summary>A page gets an HTML comment.</summary>
	[Fact]
	public void Apply_Html_UsesHtmlComment()
	{
		var result = Apply("index.html", "<!doctype html>\n<html></html>\n");

		result.Should().StartWith("<!doctype html>\n<!--\n  Copyright (C) ").And.Contain("\n  File: index.html\n\n")
			.And.EndWith("\n-->\n\n<html></html>\n");
	}

	/// <summary>What must be first in a file stays first.</summary>
	[Theory]
	[InlineData("a.ts", "#!/usr/bin/env bun\n")]
	[InlineData("a.css", "@charset \"utf-8\";\n")]
	[InlineData("index.html", "<!DOCTYPE html>\n")]
	public void Apply_Prologue_StaysFirst(string file, string prologue)
	{
		Apply(file, prologue + "x\n").Should().Be(prologue + Head(file) + "x\n");
	}

	/// <summary>An inner attribute of Rust is not a shebang.</summary>
	[Fact]
	public void Apply_InnerAttribute_StaysBelow()
	{
		Apply("a.rs", "#![cfg(windows)]\n").Should().Be(Head("a.rs") + "#![cfg(windows)]\n");
	}

	/// <summary>A second run changes nothing.</summary>
	[Theory]
	[InlineData("a.cs", "class A;\n")]
	[InlineData("a.ts", "#!/usr/bin/env bun\nexport {};\n")]
	[InlineData("a.css", "@charset \"utf-8\";\r\nbody {}\r\n")]
	[InlineData("index.html", "<!doctype html>\n<html></html>\n")]
	[InlineData("a.rs", "//! Docs.\n")]
	public void Apply_Twice_SameAsOnce(string file, string content)
	{
		var once = Apply(file, content);

		Apply(file, once).Should().Be(once);
	}

	/// <summary>A header that this tool wrote before is replaced, whatever it names.</summary>
	[Theory]
	[InlineData("a.cs")]
	[InlineData("index.html")]
	public void Apply_OwnHeader_Replaced(string file)
	{
		var old = SourceKind.Of(file)!.Apply("x\n", "Old.Project", "old-name").ReplaceLineEndings("\n");

		Apply(file, old).Should().Be(Head(file) + "x\n");
	}

	/// <summary>A comment that only speaks of copyright is documentation, and is kept.</summary>
	[Theory]
	[InlineData("a.ts", "/** Gathers the Copyright lines. */\n")]
	[InlineData("a.ts", "// Copyright files are read here.\n")]
	[InlineData("a.css", "/* Copyright (C) 2020 somebody else */\n")]
	[InlineData("index.html", "<!-- Copyright notice of the page -->\n")]
	public void Apply_ForeignComment_Kept(string file, string comment)
	{
		Apply(file, comment).Should().Be(Head(file) + comment);
	}

	/// <summary>Files of other kinds get no header.</summary>
	[Fact]
	public void Of_Data_Nothing()
	{
		SourceKind.Of("package.json").Should().BeNull();
	}

	/// <summary>A header below another line moves back to the top, and the blank lines do not pile up.</summary>
	[Theory]
	[InlineData("a.cs", "using A;\n", "using B;\n")]
	[InlineData("a.ts", "#!/usr/bin/env bun\n", "export {};\n")]
	[InlineData("index.html", "<!-- note -->\n", "<html></html>\n")]
	public void Apply_HeaderBelowLine_MovedUp(string file, string above, string below)
	{
		var result = Apply(file, above + "\n" + Head(file) + below);

		result.Should().Be(Apply(file, above + "\n" + below));
		result.Split("Copyright (C)").Should().HaveCount(2);
	}

	/// <summary>The project is the name of the nearest manifest that has one.</summary>
	[Theory]
	[InlineData("a.ts", "package.json", "{ \"name\": \"slidefiller-desktop\" }", "slidefiller-desktop")]
	[InlineData("a.rs", "Cargo.toml", "[package]\nversion = \"1\"\nname = \"native\"\n", "native")]
	[InlineData("a.cs", "App.csproj", "<Project/>", "App")]
	public void ProjectOf_Manifest_ItsName(string file, string manifest, string text, string name)
	{
		ProjectBelow(file, manifest, text, "{ \"private\": true }").Should().Be(name);
	}

	/// <summary>A manifest whose name cannot be read counts as one without a name.</summary>
	[Theory]
	[InlineData("{ // a comment\n }")]
	[InlineData("[]")]
	[InlineData("{ \"name\": 1 }")]
	public void ProjectOf_UnreadableName_Skipped(string text)
	{
		ProjectBelow("a.ts", "package.json", "{ \"name\": \"app\" }", text).Should().Be("app");
	}

	/// <summary>A manifest above the root names nothing.</summary>
	[Fact]
	public void ProjectOf_AboveRoot_Nothing()
	{
		var folder = Directory.CreateTempSubdirectory();
		try
		{
			File.WriteAllText(Path.Combine(folder.FullName, "package.json"), "{ \"name\": \"outside\" }");
			var root = folder.CreateSubdirectory("repository").FullName;

			SourceKind.Of("a.ts")!.ProjectOf(Path.Combine(root, "a.ts"), root).Should().BeNull();
		}
		finally
		{
			folder.Delete(true);
		}
	}

	/// <summary>The project of a file in a folder with its own <c>package.json</c>, below a root with a manifest.</summary>
	private static string? ProjectBelow(string file, string manifest, string text, string nearest)
	{
		var folder = Directory.CreateTempSubdirectory();
		try
		{
			File.WriteAllText(Path.Combine(folder.FullName, manifest), text);
			var below = folder.CreateSubdirectory("shots");
			File.WriteAllText(Path.Combine(below.FullName, "package.json"), nearest);

			return SourceKind.Of(file)!.ProjectOf(Path.Combine(below.FullName, file), folder.FullName);
		}
		finally
		{
			folder.Delete(true);
		}
	}
}
