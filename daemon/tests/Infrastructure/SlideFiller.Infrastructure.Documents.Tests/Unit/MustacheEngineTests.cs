/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Documents.Tests
 * File: MustacheEngineTests.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;
using MustacheEngine = SlideFiller.Infrastructure.Documents.Services.MustacheEngine;

namespace SlideFiller.Infrastructure.Documents.Tests.Unit;

/// <summary>
///     Unit tests for <see cref="MustacheEngine" />, verifying placeholder scanning and
///     template rendering behavior including smart data-type parsing.
/// </summary>
public sealed class MustacheEngineTests
{
	private readonly MustacheEngine _engine = new(NullLogger<MustacheEngine>.Instance);

	#region Plain placeholders

	/// <summary>A value that looks like an array or JSON is printed as the cell holds it in a plain placeholder.</summary>
	[Theory]
	[InlineData("[12]")]
	[InlineData("[2024, 2025]")]
	[InlineData("{1, 2, 3}")]
	[InlineData("{\"a\":1}")]
	public void Render_ArrayOrJsonInPlainPlaceholder_PrintsCellText(string value)
	{
		var result = _engine.Render("{{v}} {{{v}}}", new Dictionary<string, string> { ["v"] = value });

		result.Should().Be($"{value} {value}");
	}

	#endregion

	#region ScanPlaceholders

	/// <summary>A comment may go over lines and paragraphs, and shows nothing.</summary>
	/// <param name="text">The text of a box: <c>\r</c> between paragraphs, <c>\v</c> for a line break.</param>
	[Theory]
	[InlineData("{{! a note\rsecond line }}")]
	[InlineData("{{! a note\vsecond line }}")]
	[InlineData("{{\r! note}}")]
	[InlineData("{{{! a } note\r }}}")]
	public void Render_CommentOverABreak_ShowsNothing(string text)
	{
		_engine.ScanPlaceholders(text).Should().BeEmpty();
		_engine.Render(text, new Dictionary<string, string>()).Should().BeEmpty();
	}

	/// <summary>A tag cut in two by a line break or the end of a paragraph is text to every reading of it.</summary>
	/// <param name="text">The text of a box: <c>\r</c> between paragraphs, <c>\v</c> for a line break.</param>
	[Theory]
	[InlineData("{{{Na\rme}}}")]
	[InlineData("{{{Na\vme}}}")]
	[InlineData("{{{Name\r}}}")]
	[InlineData("{{\nName}}")]
	[InlineData("{{#Na\vme}}")]
	public void Render_TagCutByABreak_StaysAsWritten(string text)
	{
		var values = new Dictionary<string, string> { ["Name"] = "x" };

		_engine.ScanPlaceholders(text).Should().BeEmpty();
		_engine.ScanShown(text).Should().BeEmpty();
		_engine.Render(text, values).Should().Be(text);
	}

	/// <summary>
	///     Verifies that <see cref="MustacheEngine.ScanPlaceholders" /> returns an empty set
	///     for null, empty, or whitespace-only input.
	/// </summary>
	[Theory]
	[InlineData("")]
	[InlineData("   ")]
	[InlineData("\t\n")]
	public void ScanPlaceholders_NullOrWhiteSpace_ReturnsEmptySet(string text)
	{
		var result = _engine.ScanPlaceholders(text);

		result.Should().BeEmpty();
	}

	/// <summary>
	///     Verifies that <see cref="MustacheEngine.ScanPlaceholders" /> extracts the key from
	///     a simple double-brace variable tag.
	/// </summary>
	[Fact]
	public void ScanPlaceholders_SimpleVariableTag_ReturnsKey()
	{
		var result = _engine.ScanPlaceholders("Hello {{name}}!");

		result.Should().ContainSingle().Which.Should().Be("name");
	}

	/// <summary>A name is what stands between the braces, as the header of a column does: spaces and signs belong to it.</summary>
	[Theory]
	[InlineData("{{Họ và tên}}", "Họ và tên")]
	[InlineData("{{ Điểm (HK2) }}", "Điểm (HK2)")]
	[InlineData("{{{Ngày/tháng}}}", "Ngày/tháng")]
	[InlineData("{{Tỉ lệ %}}", "Tỉ lệ %")]
	public void ScanAndRender_NameLikeAColumnHeader_FindsAndFillsIt(string text, string name)
	{
		_engine.ScanPlaceholders(text).Should().Equal(name);
		_engine.Render($"a {text} b", new Dictionary<string, string> { [name] = "1, 2" }).Should().Be("a 1, 2 b");
	}

	/// <summary>A section can have such a name too.</summary>
	[Fact]
	public void ScanAndRender_BlockWithASpace_ShowsIt()
	{
		const string text = "{{#Môn học}}[{{.}}]{{/Môn học}}{{^Môn học}}none{{/Môn học}}";

		_engine.ScanPlaceholders(text).Should().Equal("Môn học");
		_engine.Render(text, new Dictionary<string, string> { ["Môn học"] = "Toán,Lý" }).Should().Be("[Toán,Lý]");
	}

	/// <summary>Braces that never close cost no more than the length of the text, however many blanks follow them.</summary>
	[Fact]
	public void ScanAndRender_OpenBracesBeforeManyBlanks_IsQuick()
	{
		var text = "{{" + new string(' ', 3_000) + "x";
		var work = () =>
		{
			_engine.ScanPlaceholders(text).Should().BeEmpty();
			_engine.Render(text, new Dictionary<string, string> { ["name"] = "An" }).Should().Be(text);
		};

		work.ExecutionTime().Should().BeLessThan(TimeSpan.FromSeconds(1));
	}

	/// <summary>Braces around a line break, a comment or nothing name nothing.</summary>
	[Theory]
	[InlineData("{{a\rb}}")]
	[InlineData("{{a\vb}}")]
	[InlineData("{{! a note }}")]
	[InlineData("{{ }}")]
	[InlineData("{{.}}")]
	[InlineData("{{! with {single} braces }}")]
	[InlineData("{{>partial}}")]
	[InlineData("{{=x}}")]
	public void ScanPlaceholders_NotAName_FindsNothing(string text)
	{
		_engine.ScanPlaceholders(text).Should().BeEmpty();
	}

	/// <summary>
	///     Verifies that <see cref="MustacheEngine.ScanPlaceholders" /> extracts the key from
	///     a triple-brace (unescaped) tag.
	/// </summary>
	[Fact]
	public void ScanPlaceholders_TripleBraceTag_ReturnsKey()
	{
		var result = _engine.ScanPlaceholders("{{{rawHtml}}}");

		result.Should().ContainSingle().Which.Should().Be("rawHtml");
	}

	/// <summary>
	///     Verifies that <see cref="MustacheEngine.ScanPlaceholders" /> returns the root key from
	///     a section tag, stripping the leading <c>#</c> or <c>^</c> prefix, and includes keys
	///     found within the section.
	/// </summary>
	[Theory]
	[InlineData("{{#items}}x{{/items}}", new[] { "items" })]
	[InlineData("{{^empty}}y{{/empty}}", new[] { "empty" })]
	[InlineData("{{#object}}{{{shouldIncluded}}} + {{andThisToo}}{{/object}}",
		new[] { "object", "shouldIncluded", "andThisToo" })]
	[InlineData("{{^list}}- Hello {{.}}!{{/list}}", new[] { "list" })]
	public void ScanPlaceholders_SectionTag_ReturnsAllContainedKeys(string text, string[] expectedKeys)
	{
		var result = _engine.ScanPlaceholders(text);

		result.Should().BeEquivalentTo(expectedKeys);
	}

	/// <summary>
	///     Verifies that <see cref="MustacheEngine.ScanPlaceholders" /> ignores comment tags
	///     (<c>{{!…}}</c>) and closing section tags (<c>{{/…}}</c>).
	/// </summary>
	[Fact]
	public void ScanPlaceholders_CommentAndClosingTags_AreIgnored()
	{
		var result = _engine.ScanPlaceholders("{{! this is a comment }} {{/section}}");

		result.Should().BeEmpty();
	}

	/// <summary>A dot and a sign inside three braces belong to the name, which is found and filled as a whole.</summary>
	[Theory]
	[InlineData("{{S.T.T}}", "S.T.T")]
	[InlineData("{{{TP. HCM}}}", "TP. HCM")]
	[InlineData("{{{#STT}}}", "#STT")]
	[InlineData("{{{ /x }}}", "/x")]
	public void ScanAndRender_NameWithDotOrSign_IsOneName(string text, string name)
	{
		_engine.ScanPlaceholders(text).Should().Equal(name);
		_engine.ScanShown(text).Should().Equal(name);
		_engine.Render(text, new Dictionary<string, string> { [name] = "5" }).Should().Be("5");
	}

	/// <summary>
	///     Verifies that <see cref="MustacheEngine.ScanPlaceholders" /> returns all distinct keys
	///     when multiple different placeholders appear.
	/// </summary>
	[Fact]
	public void ScanPlaceholders_MultipleUniqueKeys_ReturnsAll()
	{
		var result = _engine.ScanPlaceholders("{{first}} and {{second}} and {{third}}");

		result.Should().BeEquivalentTo("first", "second", "third");
	}

	/// <summary>
	///     Verifies that <see cref="MustacheEngine.ScanPlaceholders" /> returns multiple distinct
	///     root keys when several different section tags are present.
	/// </summary>
	[Fact]
	public void ScanPlaceholders_MultipleSectionTags_ReturnsAllRootKeys()
	{
		const string text =
			"{{#first}}a{{/first}} {{#second}}{{shouldHave}}{{/second}} {{^third}}{{{! hmmm}}} {{.}}{{/third}}";

		var result = _engine.ScanPlaceholders(text);

		result.Should().BeEquivalentTo("first", "second", "shouldHave", "third");
	}

	/// <summary>
	///     Verifies that <see cref="MustacheEngine.ScanPlaceholders" /> returns a single entry
	///     when the same key appears multiple times, regardless of case.
	/// </summary>
	[Fact]
	public void ScanPlaceholders_DuplicateKeysIgnoringCase_ReturnedOnce()
	{
		var result = _engine.ScanPlaceholders("{{Name}} {{name}} {{NAME}}");

		result.Should().ContainSingle();
	}

	/// <summary>
	///     Verifies that <see cref="MustacheEngine.ScanPlaceholders" /> correctly extracts the key
	///     from a tag that contains surrounding whitespace (<c>{{ name }}</c>), trimming it to the
	///     bare key name.
	/// </summary>
	[Fact]
	public void ScanPlaceholders_WhitespaceInsideTag_KeyExtractedWithoutWhitespace()
	{
		var result = _engine.ScanPlaceholders("{{ name }}");

		result.Should().ContainSingle().Which.Should().Be("name");
	}

	/// <summary>
	///     Verifies that <see cref="MustacheEngine.ScanPlaceholders" /> returns both keys when two
	///     placeholders appear immediately adjacent with no separator between them.
	/// </summary>
	[Fact]
	public void ScanPlaceholders_AdjacentPlaceholders_BothKeysReturned()
	{
		var result = _engine.ScanPlaceholders("{{a}}{{b}}");

		result.Should().BeEquivalentTo("a", "b");
	}

	#endregion

	#region Render

	/// <summary>Without any value every placeholder stays as written.</summary>
	[Fact]
	public void Render_NoValues_PlaceholdersStayAsWritten()
	{
		_engine.Render("Hello {{name}}!", new Dictionary<string, string>()).Should().Be("Hello {{name}}!");
	}

	/// <summary>
	///     Verifies that <see cref="MustacheEngine.Render" /> returns the template unchanged when
	///     the template text is empty or whitespace.
	/// </summary>
	[Theory]
	[InlineData("")]
	[InlineData("   ")]
	public void Render_EmptyOrWhitespaceTemplate_ReturnsTemplateUnchanged(string template)
	{
		var result = _engine.Render(template, new Dictionary<string, string> { ["key"] = "value" });

		result.Should().Be(template);
	}

	/// <summary>
	///     Verifies that <see cref="MustacheEngine.Render" /> replaces a single double-brace
	///     placeholder with its corresponding value.
	/// </summary>
	[Fact]
	public void Render_SingleVariablePlaceholder_ReplacedWithValue()
	{
		var result = _engine.Render("Hello {{name}}!", new Dictionary<string, string> { ["name"] = "World" });

		result.Should().Be("Hello World!");
	}

	/// <summary>
	///     Verifies that <see cref="MustacheEngine.Render" /> replaces a triple-brace placeholder
	///     with its raw value (no HTML encoding applied).
	/// </summary>
	[Fact]
	public void Render_TripleBracePlaceholder_ReplacedWithRawValue()
	{
		var result = _engine.Render("{{{raw}}}", new Dictionary<string, string> { ["raw"] = "<b>bold</b>" });

		result.Should().Be("<b>bold</b>");
	}

	/// <summary>
	///     Verifies that <see cref="MustacheEngine.Render" /> replaces multiple distinct placeholders
	///     in a single pass.
	/// </summary>
	[Fact]
	public void Render_MultiplePlaceholders_AllReplaced()
	{
		var values = new Dictionary<string, string> { ["first"] = "A", ["second"] = "B" };

		var result = _engine.Render("{{first}}-{{second}}", values);

		result.Should().Be("A-B");
	}

	/// <summary>A placeholder without a column stays as written, however it is written.</summary>
	[Theory]
	[InlineData("Hello {{missing}}!")]
	[InlineData("Hello {{{missing}}}!")]
	[InlineData("Hello {{ Họ và tên }}!")]
	[InlineData("Hello {{&missing}}!")]
	[InlineData("Hello {{missing.first}}!")]
	[InlineData("Hello {{}}!")]
	[InlineData("Hello {{ }}!")]
	public void Render_PlaceholderWithoutColumn_StaysAsWritten(string template)
	{
		var result = _engine.Render(template, new Dictionary<string, string> { ["other"] = "x" });

		result.Should().Be(template);
	}

	/// <summary>A block without a column keeps both tags and shows its content, filled as usual.</summary>
	/// <param name="template">The text with <c>u</c> and <c>v</c> without a column.</param>
	/// <param name="expected">The text after filling.</param>
	[Theory]
	[InlineData("{{#u}}{{{on}}}{{/u}}", "{{#u}}1{{/u}}")]
	[InlineData("{{^u}}{{{on}}}{{/u}}", "{{^u}}1{{/u}}")]
	[InlineData("{{ #u }}a{{ /U }}", "{{ #u }}a{{ /U }}")]
	[InlineData("{{#u}}{{^v}}{{{on}}}{{/v}}{{/u}}", "{{#u}}{{^v}}1{{/v}}{{/u}}")]
	[InlineData("{{#u}}{{#off}}a{{/off}}{{^off}}b{{/off}}{{/u}}", "{{#u}}b{{/u}}")]
	[InlineData("{{#off}}{{#u}}{{{v}}}{{/u}}{{/off}}{{{on}}}", "1")]
	[InlineData("{{#on}}{{#u}}{{{v}}}{{/u}}{{/on}}", "{{#u}}{{{v}}}{{/u}}")]
	[InlineData("{{#u}}{{{.}}}{{/u}}", "{{#u}}{{{.}}}{{/u}}")]
	[InlineData("{{#on}}{{#u}}{{{.}}}{{/u}}{{{.}}}{{/on}}", "{{#u}}{{{.}}}{{/u}}1")]
	public void Render_BlockWithoutColumn_KeepsItsTagsAndShowsItsContent(string template, string expected)
	{
		var values = new Dictionary<string, string> { ["on"] = "1", ["off"] = "" };

		_engine.Render(template, values).Should().Be(expected);
	}

	/// <summary>A blank value inside a block without a column leaves a gap, as that block is shown.</summary>
	[Fact]
	public void ScanMissed_BlankInBlockWithoutColumn_IsMissed()
	{
		var values = new Dictionary<string, string> { ["Phone"] = "" };

		_engine.ScanMissed("{{#u}}{{{Phone}}}{{/u}}", values).Should().Equal("Phone");
	}

	/// <summary>Whatever a cell holds is text: it is shown as written, once, and never taken for a blank one.</summary>
	[Theory]
	[InlineData("12 Lê Lợi, Quận 1, Huế")]
	[InlineData("0")]
	[InlineData("false")]
	[InlineData("8,5")]
	[InlineData("{a, b}")]
	[InlineData("[1, 2]")]
	[InlineData("[]")]
	[InlineData("{\"City\": \"Huế\"}")]
	public void Render_AnyTextInABlock_IsShownOnceAsWritten(string value)
	{
		const string text = "{{{v}}}|{{#v}}<{{{v}}}><{{{.}}}>{{/v}}{{^v}}none{{/v}}";

		var result = _engine.Render(text, new Dictionary<string, string> { ["v"] = value });

		result.Should().Be($"{value}|<{value}><{value}>");
	}

	/// <summary>A dot is the value of the innermost block, and nothing outside a block or where that value is blank.</summary>
	[Theory]
	[InlineData("{{#a}}{{#b}}{{.}}{{/b}}{{.}}{{/a}}", "21")]
	[InlineData("[{{.}}]", "[]")]
	[InlineData("{{^none}}[{{.}}]{{/none}}", "[]")]
	public void Render_Dot_IsTheValueOfTheInnermostBlock(string text, string expected)
	{
		var values = new Dictionary<string, string> { ["a"] = "1", ["b"] = "2", ["none"] = "" };

		_engine.Render(text, values).Should().Be(expected);
	}

	/// <summary>What stands in a hidden block stays hidden, whatever the blocks in it are.</summary>
	[Fact]
	public void Render_BlockInsideAHiddenOne_StaysHidden()
	{
		const string text = "{{#none}}{{#a}}x{{/a}}{{^none}}y{{/none}}z{{/none}}!";

		_engine.Render(text, new Dictionary<string, string> { ["a"] = "1", ["none"] = "" }).Should().Be("!");
	}

	/// <summary>The end of a block may differ from its start in case, as every name may.</summary>
	[Fact]
	public void Render_EndInOtherCase_ClosesTheBlock()
	{
		_engine.Render("{{#Name}}{{NAME}}{{/name}}", new Dictionary<string, string> { ["nAme"] = "An" }).Should().Be("An");
	}

	/// <summary>A text whose blocks do not match stays as it is written.</summary>
	[Theory]
	[InlineData("{{a}}{{#a}}x")]
	[InlineData("{{a}}{{/a}}")]
	[InlineData("{{#a}}{{#b}}{{/a}}{{/b}}")]
	public void Render_BlocksDoNotMatch_StaysAsWritten(string text)
	{
		_engine.Render(text, new Dictionary<string, string> { ["a"] = "1", ["b"] = "2" }).Should().Be(text);
	}

	/// <summary>A comment leaves nothing; a partial and a change of the braces are not supported and stay as written.</summary>
	[Theory]
	[InlineData("{{! with {single} braces }}{{a}}", "1")]
	[InlineData("{{{! note }}}{{a}}", "1")]
	[InlineData("{{>a}}{{a}}", "{{>a}}1")]
	[InlineData("{{=<% %>=}}{{a}}", "{{=<% %>=}}1")]
	public void Render_CommentOrUnsupportedTag_IsDroppedOrStays(string text, string expected)
	{
		_engine.Render(text, new Dictionary<string, string> { ["a"] = "1" }).Should().Be(expected);
	}

	/// <summary>
	///     Verifies that <see cref="MustacheEngine.Render" /> outputs an empty string for a placeholder
	///     whose resolved value is an empty string.
	/// </summary>
	[Fact]
	public void Render_EmptyValue_PlaceholderReplacedWithEmptyString()
	{
		var result = _engine.Render("Hello {{name}}!", new Dictionary<string, string> { ["name"] = "" });

		result.Should().Be("Hello !");
	}

	/// <summary>
	///     Verifies that <see cref="MustacheEngine.Render" /> does not double-interpret a resolved value
	///     that contains Mustache syntax — the braces are emitted literally in the output.
	/// </summary>
	[Fact]
	public void Render_ValueContainsMustacheCharacters_OutputIsLiteralNotDoubleRendered()
	{
		var result = _engine.Render("{{key}}", new Dictionary<string, string> { ["key"] = "{{nested}}" });

		result.Should().Be("{{nested}}");
	}

	/// <summary>
	///     Verifies that <see cref="MustacheEngine.Render" /> correctly resolves a tag that contains
	///     surrounding whitespace (<c>{{ name }}</c>), treating it identically to <c>{{name}}</c>.
	/// </summary>
	[Fact]
	public void Render_WhitespaceInsideTag_ReplacedWithValue()
	{
		var result = _engine.Render("{{ name }}", new Dictionary<string, string> { ["name"] = "Alice" });

		result.Should().Be("Alice");
	}

	/// <summary>
	///     Verifies that <see cref="MustacheEngine.Render" /> replaces two adjacent placeholders
	///     that appear with no separator between them, each independently resolved.
	/// </summary>
	[Fact]
	public void Render_AdjacentPlaceholders_BothReplaced()
	{
		var result = _engine.Render("{{a}}{{b}}", new Dictionary<string, string> { ["a"] = "Hello", ["b"] = "World" });

		result.Should().Be("HelloWorld");
	}

	/// <summary>
	///     Verifies that an inner placeholder inside a truthy section is resolved from the root
	///     resolved-value dictionary when its key is present. The section value acts as a truthy
	///     guard; the key independently looks up the inner placeholder.
	/// </summary>
	[Fact]
	public void Render_SectionWithInnerPlaceholderInValues_PlaceholderResolved()
	{
		// "show" is truthy (non-empty string) → section renders once
		// {{name}} falls back to root dict and resolves to "Alice"
		const string template = "{{#show}}Hello {{name}}!{{/show}}";
		var values = new Dictionary<string, string> { ["show"] = "true", ["name"] = "Alice" };

		var result = _engine.Render(template, values);

		result.Should().Be("Hello Alice!");
	}

	/// <summary>
	///     Verifies that an inner placeholder without a column inside a shown section stays as written, as it would
	///     outside one.
	/// </summary>
	[Fact]
	public void Render_SectionWithInnerPlaceholderWithoutColumn_StaysAsWritten()
	{
		const string template = "{{#show}}Hello {{missing}}!{{/show}}";
		var values = new Dictionary<string, string> { ["show"] = "true" };

		var result = _engine.Render(template, values);

		result.Should().Be("Hello {{missing}}!");
	}

	/// <summary>
	///     Verifies that an inverted section (<c>{{^key}}</c>) renders its body when the key's
	///     resolved value is an empty string (Mustache falsy).
	/// </summary>
	[Fact]
	public void Render_InvertedSection_RendersWhenValueFalsy()
	{
		const string template = "{{^empty}}shown{{/empty}}";
		var values = new Dictionary<string, string> { ["empty"] = "" };

		var result = _engine.Render(template, values);

		result.Should().Be("shown");
	}

	/// <summary>
	///     Verifies that an inverted section (<c>{{^key}}</c>) suppresses its body when the key's
	///     resolved value is a non-empty truthy string.
	/// </summary>
	[Fact]
	public void Render_InvertedSection_SuppressedWhenValueTruthy()
	{
		const string template = "{{^present}}hidden{{/present}}";
		var values = new Dictionary<string, string> { ["present"] = "x" };

		var result = _engine.Render(template, values);

		result.Should().BeEmpty();
	}

	#endregion

	/// <summary>Only a name written outside every block is always on the slide.</summary>
	[Theory]
	[InlineData("{{A}} {{{B}}} {{&C}}", "A,B,C")]
	[InlineData("{{#A}}{{A}} {{B}}{{/A}}", "")]
	[InlineData("{{#A}}{{B}}{{/A}} {{B}} {{^A}}{{C}}{{/A}}", "B")]
	[InlineData("{{A.Name}}", "A.Name")]
	public void ScanShown_Text_GivesTheNamesOutsideBlocks(string text, string names)
	{
		new MustacheEngine().ScanShown(text).Should().BeEquivalentTo(names.Split(',', StringSplitOptions.RemoveEmptyEntries));
	}

	/// <summary>A blank value is missed only where its block is shown.</summary>
	[Theory]
	[InlineData("{{Mail}}", "Mail")]
	[InlineData("{{^None}}{{{mail}}}{{/None}}", "mail")]
	[InlineData("{{^Phone}}{{Mail}}{{/Phone}}", "")]
	[InlineData("{{#Phone}}{{&Mail}}{{/Phone}}", "Mail")]
	[InlineData("{{#Phone}}{{^None}}{{Mail}}{{/None}}{{/Phone}}", "Mail")]
	[InlineData("{{#Mail}}{{Mail}}{{/Mail}}{{^Mail}}no mail{{/Mail}}", "")]
	[InlineData("{{#Tags}}{{Mail}}{{/Tags}}", "Mail")]
	[InlineData("{{#Phone}}{{Other}}{{/Phone}}", "")]
	[InlineData("{{#Phone}}{{Mail}}", "")]
	public void ScanMissed_Text_GivesTheBlankNamesItShows(string text, string names)
	{
		var values = new Dictionary<string, string>
		{
			["Mail"] = "", ["None"] = "", ["Phone"] = "1", ["Tags"] = "a, b"
		};

		new MustacheEngine().ScanMissed(text, values).Should()
			.BeEquivalentTo(names.Split(',', StringSplitOptions.RemoveEmptyEntries));
	}
}
