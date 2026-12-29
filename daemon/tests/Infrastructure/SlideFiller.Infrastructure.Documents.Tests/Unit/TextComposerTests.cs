/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Documents.Tests
 * File: TextComposerTests.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;
using SlideFiller.Domain.Documents.Presentations;
using Xunit;
using MustacheEngine = SlideFiller.Infrastructure.Documents.Services.MustacheEngine;
using TextComposer = SlideFiller.Application.Generation.Logic.TextComposer;

namespace SlideFiller.Infrastructure.Documents.Tests.Unit;

/// <summary>
///     Unit tests for <see cref="TextComposer" />, verifying the six-step compose algorithm:
///     flatten → scan → build marked template → render → parse chunks → reconstruct shape.
///     Tests use hand-coded <see cref="FakeTextBox" />, <see cref="FakeParagraph" />, and
///     <see cref="FakeTextPart" /> stubs to provide mutable state without mocking overhead.
/// </summary>
public sealed class TextComposerTests
{
	private readonly TextComposer _composer =
		new(new MustacheEngine(NullLogger<MustacheEngine>.Instance));

	#region Helpers

	private static FakeTextBox ShapeWithParagraphs(params string[][] paragraphTexts)
	{
		var shape = new FakeTextBox();
		foreach (var parts in paragraphTexts)
			shape.AddParagraphWith(parts);
		return shape;
	}

	private static Dictionary<string, string> Values(params (string key, string value)[] pairs)
	{
		return pairs.ToDictionary(p => p.key, p => p.value);
	}

	#endregion

	#region No-op cases

	/// <summary>
	///     Verifies that <see cref="TextComposer.Compose" /> does nothing when the shape has no paragraphs.
	/// </summary>
	[Fact]
	public void Compose_ShapeHasNoParagraphs_ShapeUnchanged()
	{
		var shape = new FakeTextBox();

		_composer.Compose(shape, Values(("name", "World")));

		shape.ParagraphCount.Should().Be(0);
	}

	/// <summary>Placeholders without a value leave no text, also when no placeholder of the template has one.</summary>
	[Fact]
	public void Compose_NoValues_PlaceholdersBecomeEmpty()
	{
		var shape = ShapeWithParagraphs(["Hello {{name}}"]);

		_composer.Compose(shape, new Dictionary<string, string>());

		shape.ParagraphTexts.Should().Equal("Hello ");
	}

	#endregion

	#region Single placeholder in single TextPart

	/// <summary>
	///     Verifies that a single placeholder in a single <see cref="TextPart" /> is replaced
	///     with the provided value.
	/// </summary>
	[Fact]
	public void Compose_SinglePlaceholderInSinglePart_IsReplaced()
	{
		var shape = ShapeWithParagraphs(["Hello {{name}}!"]);

		_composer.Compose(shape, Values(("name", "World")));

		shape.AllText.Should().Be("Hello World!");
	}

	/// <summary>
	///     Verifies that static text with no placeholder remains unchanged after composition.
	/// </summary>
	[Fact]
	public void Compose_StaticTextOnlyParagraph_TextPreserved()
	{
		var shape = ShapeWithParagraphs(["No placeholders here"]);

		_composer.Compose(shape, Values(("key", "value")));

		shape.AllText.Should().Be("No placeholders here");
	}

	#endregion

	#region Multi-part paragraph

	/// <summary>A value has one format, that of the first letter of the name: braces, spaces and later letters do not count.</summary>
	[Theory]
	[InlineData("name}}", "{{", "name}}")]
	[InlineData("name", "{{{", "name", "}}}")]
	[InlineData("n", "{{{", "n", "ame", "}}}")]
	[InlineData("name", "{{{ ", "name", " }}}")]
	[InlineData("name", "{{& ", "name", "}}")]
	[InlineData("{{na", "{{na", "me}}")]
	public void Compose_PlaceholderWithSeveralFormats_TakesFormatOfFirstLetter(string expected, params string[] parts)
	{
		var shape = ShapeWithParagraphs(parts);

		_composer.Compose(shape, Values(("name", "Alice Smith")));

		shape.FormattedTexts.Should().Equal(("Alice Smith", expected));
	}

	/// <summary>The text around a placeholder keeps each of its formats, also in a part it shares with the braces.</summary>
	[Fact]
	public void Compose_StaticTextWithSeveralFormats_KeepsEachFormat()
	{
		var shape = ShapeWithParagraphs(["Dear ", "Mr {{", "name", "}}, wel", "come"]);

		_composer.Compose(shape, Values(("name", "Bob")));

		shape.FormattedTexts.Should().Equal(("Dear ", "Dear "), ("Mr ", "Mr {{"), ("Bob", "name"),
			(", wel", "}}, wel"), ("come", "come"));
	}

	/// <summary>A tag like a paragraph break whose number is too large is ordinary text.</summary>
	[Fact]
	public void Compose_ParagraphBreakNumberTooLarge_IsPlainText()
	{
		var shape = ShapeWithParagraphs(["{{name}}"]);

		_composer.Compose(shape, Values(("name", "a<pb_99999999999/>b")));

		var parts = shape.Paragraphs.Cast<FakeParagraph>().Single().TextParts.Cast<FakeTextPart>();
		string.Concat(parts.Select(p => p.Text)).Should().Be("a<pb_99999999999/>b");
	}

	/// <summary>
	///     Verifies that a paragraph with multiple text parts containing separate placeholders
	///     has all placeholders replaced independently.
	/// </summary>
	[Fact]
	public void Compose_MultiplePlaceholdersInOneParagraph_AllReplaced()
	{
		var shape = ShapeWithParagraphs(["{{first}} and {{second}}"]);

		_composer.Compose(shape, Values(("first", "A"), ("second", "B")));

		shape.AllText.Should().Be("A and B");
	}

	#endregion

	#region Multi-paragraph shape

	/// <summary>
	///     Verifies that a shape with multiple paragraphs produces the same number of output paragraphs
	///     after composition when no section expansion occurs.
	/// </summary>
	[Fact]
	public void Compose_MultiParagraphShape_ParagraphCountPreserved()
	{
		var shape = ShapeWithParagraphs(
			["Line {{a}}"],
			["Line {{b}}"]);

		_composer.Compose(shape, Values(("a", "1"), ("b", "2")));

		shape.ParagraphCount.Should().Be(2);
	}

	/// <summary>
	///     Verifies that the text in each paragraph of a multi-paragraph shape is independently
	///     replaced with the correct value.
	/// </summary>
	[Fact]
	public void Compose_MultiParagraphShape_EachParagraphReplaced()
	{
		var shape = ShapeWithParagraphs(
			["Hello {{name}}"],
			["Score: {{score}}"]);

		_composer.Compose(shape, Values(("name", "Bob"), ("score", "100")));

		var paragraphs = shape.Paragraphs.Cast<FakeParagraph>().ToList();
		paragraphs[0].AllText().Should().Be("Hello Bob");
		paragraphs[1].AllText().Should().Be("Score: 100");
	}

	/// <summary>Static text at the end of a paragraph stays in it instead of joining the next paragraph.</summary>
	[Fact]
	public void Compose_StaticParagraphBeforePlaceholder_ParagraphsStaySeparate()
	{
		var shape = ShapeWithParagraphs(["A"], ["B {{x}}"]);

		_composer.Compose(shape, Values(("x", "X")));

		shape.ParagraphTexts.Should().Equal("A", "B X");
	}

	/// <summary>Paragraphs that are blank in the template are spacing the author chose, so they survive.</summary>
	[Fact]
	public void Compose_BlankTemplateParagraph_IsKept()
	{
		var shape = ShapeWithParagraphs([""], ["{{x}}"], [""], [""], ["{{x}}"], [""]);

		_composer.Compose(shape, Values(("x", "X")));

		shape.ParagraphTexts.Should().Equal("", "X", "", "", "X", "");
	}

	#endregion

	#region Text that is not a placeholder

	/// <summary>A shape without any tag keeps its own paragraphs: they are never rebuilt.</summary>
	[Fact]
	public void Compose_ShapeWithoutTag_KeepsItsParagraphs()
	{
		var shape = ShapeWithParagraphs(["Title"], ["Subtitle"]);
		var before = shape.Paragraphs.ToList();

		_composer.Compose(shape, Values(("x", "X")));

		shape.Paragraphs.Should().Equal(before);
	}

	/// <summary>Braces that never close are plain text, wherever they are.</summary>
	[Theory]
	[InlineData("Hello {{ world", "Hello {{ world")]
	[InlineData("{{x}} and {{ more", "X and {{ more")]
	[InlineData("a {{ b {{x}}", "a {{ b X")]
	public void Compose_UnclosedBraces_ArePlainText(string text, string expected)
	{
		var shape = ShapeWithParagraphs([text]);

		_composer.Compose(shape, Values(("x", "X")));

		shape.AllText.Should().Be(expected);
	}

	/// <summary>A placeholder split over many text parts renders its whole value.</summary>
	[Theory]
	[InlineData("abcdefghijkl")]
	[InlineData("abcd")]
	[InlineData("a")]
	public void Compose_PlaceholderSplitIntoManyParts_ValueIsComplete(string value)
	{
		var shape = ShapeWithParagraphs(["{", "{", "l", "o", "n", "g", "}", "}"]);

		_composer.Compose(shape, Values(("long", value)));

		shape.AllText.Should().Be(value);
	}

	#endregion

	#region Cross-paragraph section and placeholder

	/// <summary>
	///     Verifies that a Mustache section whose open tag, body, and close tag each occupy a separate
	///     paragraph is expanded into one output paragraph per list item. The section paragraph template
	///     (body paragraph) is replicated once per item; the open and close tag paragraphs produce no
	///     output since their content is structural and renders empty.
	/// </summary>
	[Fact]
	public void Compose_SectionSpanningMultipleParagraphs_ExpandsIntoSeparateParagraphs()
	{
		// Para 0: open tag; Para 1: body; Para 2: close tag
		var shape = ShapeWithParagraphs(
			["{{#items}}"],
			["- {{.}}"],
			["{{/items}}"]);

		_composer.Compose(shape, Values(("items", "a,b")));

		var paragraphs = shape.Paragraphs.Cast<FakeParagraph>().ToList();
		shape.ParagraphCount.Should().Be(2);
		paragraphs[0].AllText().Should().Be("- a");
		paragraphs[1].AllText().Should().Be("- b");
	}

	/// <summary>
	///     Verifies that a Mustache section whose open tag is split across multiple <see cref="TextPart" />
	///     instances in paragraph 0, and whose close tag is split across multiple <see cref="TextPart" />
	///     instances in paragraph 2, is still correctly expanded — producing one output paragraph per list
	///     item from the body paragraph (paragraph 1).
	/// </summary>
	[Fact]
	public void Compose_SectionTagSplitAcrossPartsAndSpansMultipleParagraphs_ExpandsCorrectly()
	{
		// Para 0: open tag split across two TextParts ("{{#ite" + "ms}}")
		// Para 1: body with variable
		// Para 2: close tag split across two TextParts ("{{/" + "items}}")
		var shape = ShapeWithParagraphs(
			["{{#ite", "ms}}"],
			["item: {{.}} "],
			["{{/", "items}}"]);

		_composer.Compose(shape, Values(("items", "x,y")));

		var paragraphs = shape.Paragraphs.Cast<FakeParagraph>().ToList();
		shape.ParagraphCount.Should().Be(2);
		paragraphs[0].AllText().Should().Be("item: x ");
		paragraphs[1].AllText().Should().Be("item: y ");
	}

	/// <summary>Each item of a list takes the format of the dot that stands for it.</summary>
	[Fact]
	public void Compose_SectionBodyWithSplitPlaceholder_EachItemTakesFormatOfName()
	{
		var shape = ShapeWithParagraphs(
			["{{#items}}"],
			["{{", ".", "}}"],
			["{{/items}}"]);

		_composer.Compose(shape, Values(("items", "Alice,Bob")));

		shape.ParagraphTexts.Should().Equal("Alice", "Bob");
		shape.FormattedTexts.Should().Equal(("Alice", "."), ("Bob", "."));
	}

	/// <summary>
	///     Verifies that when the body paragraph of a cross-paragraph section contains a split
	///     placeholder whose key is absent from the resolved-value dictionary, the placeholder
	///     renders as empty and the static prefix text is preserved in each expanded paragraph.
	///     Only the static-text part produces output; no TextPart is added for the empty placeholder.
	/// </summary>
	[Fact]
	public void Compose_SectionBodyWithSplitPlaceholderAbsentFromValues_StaticPrefixPreserved()
	{
		// Para 0: section open; Para 1: "Static: " + split {{missing}}; Para 2: section close
		// "missing" is not in values → Mustache renders it as "" → only static part survives
		var shape = ShapeWithParagraphs(
			["{{#items}}"],
			["Static: {{", "missing}}"],
			["{{/items}}"]);

		_composer.Compose(shape, Values(("items", "x,y")));

		var paragraphs = shape.Paragraphs.Cast<FakeParagraph>().ToList();
		shape.ParagraphCount.Should().Be(2);

		var parts0 = paragraphs[0].TextParts.Cast<FakeTextPart>().ToList();
		parts0.Should().HaveCount(1);
		parts0[0].Text.Should().Be("Static: ");

		var parts1 = paragraphs[1].TextParts.Cast<FakeTextPart>().ToList();
		parts1.Should().HaveCount(1);
		parts1[0].Text.Should().Be("Static: ");
	}

	/// <summary>
	///     A value whose placeholder crosses a paragraph boundary goes to the paragraph where the placeholder
	///     starts, and the text after it stays in its own paragraph.
	/// </summary>
	[Fact]
	public void Compose_PlaceholderSplitAcrossParagraphBoundary_ValueStaysInFirstParagraph()
	{
		var shape = ShapeWithParagraphs(
			["Hello {{"],
			["name}}!"]);

		_composer.Compose(shape, Values(("name", "World")));

		shape.ParagraphTexts.Should().Equal("Hello World", "!");
		shape.FormattedTexts.Should().Equal(("Hello ", "Hello {{"), ("World", "name}}!"), ("!", "name}}!"));
	}

	#endregion

	#region Section expansion — edge cases

	/// <summary>
	///     Verifies that <see cref="TextComposer.Compose" /> produces no output paragraphs when
	///     the resolved value for a section key is an empty string (Mustache falsy), causing the
	///     entire section block to be suppressed regardless of how many paragraphs it spans.
	/// </summary>
	[Fact]
	public void Compose_SectionWithEmptyStringValue_ProducesNoParagraphs()
	{
		var shape = ShapeWithParagraphs(
			["{{#items}}"],
			["item: {{.}}"],
			["{{/items}}"]);

		_composer.Compose(shape, Values(("items", "")));

		shape.ParagraphCount.Should().Be(0);
	}

	/// <summary>
	///     Verifies that <see cref="TextComposer.Compose" /> produces exactly one output paragraph
	///     when the section value is a JSON array containing a single element, iterating once.
	/// </summary>
	[Fact]
	public void Compose_SectionWithSingleItemJsonArray_ProducesOneParagraph()
	{
		var shape = ShapeWithParagraphs(
			["{{#items}}"],
			["{{.}}"],
			["{{/items}}"]);

		// JSON array with one element — SmartParse parses to List<object>{"Alice"}
		_composer.Compose(shape, Values(("items", "[\"Alice\"]")));

		shape.ParagraphCount.Should().Be(1);
		shape.AllText.Should().Be("Alice");
	}

	/// <summary>
	///     Verifies that a section whose open tag, body, and close tag are all within the same
	///     paragraph produces a single output paragraph containing the concatenation of all expanded
	///     items — no paragraph boundary is created between items when the section is inline.
	/// </summary>
	[Fact]
	public void Compose_InlineSectionSameParagraph_AllItemsConcatenatedInOneParagraph()
	{
		var shape = ShapeWithParagraphs(["{{#items}}{{.}}{{/items}}"]);

		_composer.Compose(shape, Values(("items", "a,b,c")));

		shape.ParagraphCount.Should().Be(1);
		shape.AllText.Should().Be("abc");
	}

	/// <summary>
	///     Verifies that nested sections work correctly when the outer section spans multiple paragraphs
	///     and the inner section is inline within the body paragraph. Each outer iteration produces one
	///     output paragraph whose text is the concatenation of all inner items.
	/// </summary>
	[Fact]
	public void Compose_NestedSectionsOuterSpanningParagraphs_EachOuterItemYieldsOneParagraph()
	{
		// Para 0: outer open; Para 1: inline inner section; Para 2: outer close
		// outer=["x","y"] → 2 outer iterations; inner=["a","b"] → 2 inner items each
		//  body para renders inner items concatenated → "ab"; 2 outer → 2 paragraphs "ab"
		var shape = ShapeWithParagraphs(
			["{{#outer}}"],
			["{{#inner}}{{.}}{{/inner}}"],
			["{{/outer}}"]);

		_composer.Compose(shape, Values(("outer", "x,y"), ("inner", "a,b")));

		var paragraphs = shape.Paragraphs.Cast<FakeParagraph>().ToList();
		shape.ParagraphCount.Should().Be(2);
		paragraphs[0].AllText().Should().Be("ab");
		paragraphs[1].AllText().Should().Be("ab");
	}

	#endregion
}

#region Fake stubs

/// <summary>
///     A hand-coded test stub for <see cref="TextPart" /> that stores mutable text state.
/// </summary>
internal sealed class FakeTextPart(string text, string format) : TextPart
{
	/// <summary>Stands for the formatting: the text of the template part this one was made from.</summary>
	public string Format { get; } = format;

	public override string Text { get; set; } = text;
}

/// <summary>
///     A hand-coded test stub for <see cref="Paragraph" /> backed by a mutable list of <see cref="FakeTextPart" />.
/// </summary>
internal sealed class FakeParagraph : Paragraph
{
	private readonly List<FakeTextPart> _parts = [];

	/// <inheritdoc />
	public override IEnumerable<TextPart> TextParts => _parts;

	/// <inheritdoc />
	public override int TextPartCount => _parts.Count;

	/// <inheritdoc />
	public override TextPart AddTextPart(TextPart textPart)
	{
		var newPart = new FakeTextPart(textPart.Text, ((FakeTextPart)textPart).Format);
		_parts.Add(newPart);
		return newPart;
	}

	/// <inheritdoc />
	public override void RemoveAt(int index)
	{
		_parts.RemoveAt(index);
	}

	/// <summary>Returns the concatenated text of all text parts.</summary>
	public string AllText()
	{
		return string.Concat(_parts.Select(p => p.Text));
	}

	/// <summary>Appends a text part with the given text directly.</summary>
	public void AddText(string text)
	{
		_parts.Add(new FakeTextPart(text, text));
	}
}

/// <summary>
///     A hand-coded test stub for <see cref="TextBox" /> backed by a mutable list of <see cref="FakeParagraph" />.
/// </summary>
internal sealed class FakeTextBox : TextBox
{
	private readonly List<FakeParagraph> _paragraphs = [];

	/// <summary>Returns the concatenated text of all paragraphs and text parts.</summary>
	public string AllText => string.Concat(_paragraphs.Select(p => p.AllText()));

	/// <summary>Returns the text and the format of each text part.</summary>
	public IEnumerable<(string Text, string Format)> FormattedTexts => _paragraphs.SelectMany(p => p.TextParts)
		.Cast<FakeTextPart>().Select(part => (part.Text, part.Format));

	/// <summary>Returns the text of each paragraph.</summary>
	public IEnumerable<string> ParagraphTexts => _paragraphs.Select(p => p.AllText());

	/// <inheritdoc />
	public override string DisplayText => string.Concat(_paragraphs.SelectMany(p => p.TextParts).Select(t => t.Text));

	/// <inheritdoc />
	public override IEnumerable<Paragraph> Paragraphs => _paragraphs;

	/// <inheritdoc />
	public override int ParagraphCount => _paragraphs.Count;

	/// <inheritdoc />
	public override Paragraph AddParagraph(Paragraph source)
	{
		var para = new FakeParagraph();
		_paragraphs.Add(para);
		return para;
	}

	/// <inheritdoc />
	public override void ClearParagraph()
	{
		_paragraphs.Clear();
	}

	/// <summary>Appends a new paragraph with the given text parts.</summary>
	public void AddParagraphWith(params string[] texts)
	{
		var para = new FakeParagraph();
		foreach (var text in texts)
			para.AddText(text);
		_paragraphs.Add(para);
	}
}

#endregion