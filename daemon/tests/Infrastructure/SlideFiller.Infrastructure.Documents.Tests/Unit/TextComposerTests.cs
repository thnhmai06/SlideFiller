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

	/// <summary>Placeholders without a column stay as written, also when no placeholder of the template has one.</summary>
	[Fact]
	public void Compose_NoValues_PlaceholdersStayAsWritten()
	{
		var shape = ShapeWithParagraphs(["Hello {{name}}"]);

		_composer.Compose(shape, new Dictionary<string, string>());

		shape.ParagraphTexts.Should().Equal("Hello {{name}}");
	}

	/// <summary>A placeholder without a column keeps the format of each of its parts beside one that is filled.</summary>
	[Fact]
	public void Compose_PlaceholderWithoutColumn_KeepsItsTextAndFormats()
	{
		var shape = ShapeWithParagraphs(["{{{name}}} {{ ", "other", " }}"]);

		_composer.Compose(shape, Values(("Name", "World")));

		shape.FormattedTexts.Should().Equal(("World", "{{{name}}} {{ "), (" {{ ", "{{{name}}} {{ "),
			("other", "other"), (" }}", " }}"));
	}

	/// <summary>Blocks without a column keep their tags, and what stands in them is filled.</summary>
	[Fact]
	public void Compose_BlockWithoutColumn_KeepsItsTagsAndFillsItsContent()
	{
		var shape = ShapeWithParagraphs(["{{#u}}"], ["{{{name}}}"], ["{{^off}}{{{.}}}{{/off}}{{!note}}"],
			["{{/u}}"]);

		_composer.Compose(shape, Values(("name", "World"), ("off", "x")));

		shape.ParagraphTexts.Should().Equal("{{#u}}", "World", "{{/u}}");
	}

	/// <summary>A box whose block and end do not match stays as written, also when the block has no column.</summary>
	[Fact]
	public void Compose_UnclosedBlockWithoutColumn_StaysAsWritten()
	{
		var shape = ShapeWithParagraphs(["{{#u}}{{{name}}}"]);

		_composer.Compose(shape, Values(("name", "World")));

		shape.ParagraphTexts.Should().Equal("{{#u}}{{{name}}}");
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

	#region Cross-paragraph block and placeholder

	/// <summary>
	///     A block whose tags stand in paragraphs of their own shows its text once, also for a value with commas, and
	///     the paragraphs of the tags go away.
	/// </summary>
	[Fact]
	public void Compose_BlockSpanningParagraphs_ShowsItsParagraphOnce()
	{
		var shape = ShapeWithParagraphs(
			["{{#items}}"],
			["- {{items}}"],
			["{{/items}}"]);

		_composer.Compose(shape, Values(("items", "a, b")));

		shape.ParagraphTexts.Should().Equal("- a, b");
	}

	/// <summary>A block works the same when PowerPoint has split its tags into several parts.</summary>
	[Fact]
	public void Compose_BlockWithSplitTags_ShowsItsParagraphOnce()
	{
		var shape = ShapeWithParagraphs(
			["{{#ite", "ms}}"],
			["item: {{.}} "],
			["{{/", "items}}"]);

		_composer.Compose(shape, Values(("items", "x,y")));

		shape.ParagraphTexts.Should().Equal("item: x,y ");
	}

	/// <summary>The value of a block takes the format of the dot that stands for it.</summary>
	[Fact]
	public void Compose_BlockWithSplitDot_ValueTakesFormatOfDot()
	{
		var shape = ShapeWithParagraphs(
			["{{#items}}"],
			["{{", ".", "}}"],
			["{{/items}}"]);

		_composer.Compose(shape, Values(("items", "Alice,Bob")));

		shape.FormattedTexts.Should().Equal(("Alice,Bob", "."));
	}

	/// <summary>A name without a column inside a block stays as written beside its text.</summary>
	[Fact]
	public void Compose_BlockWithSplitPlaceholderWithoutColumn_StaysAsWritten()
	{
		var shape = ShapeWithParagraphs(
			["{{#items}}"],
			["Static: {{", "missing}}"],
			["{{/items}}"]);

		_composer.Compose(shape, Values(("items", "x")));

		var paragraph = shape.Paragraphs.Cast<FakeParagraph>().Should().ContainSingle().Subject;
		paragraph.AllText().Should().Be("Static: {{missing}}");
	}

	/// <summary>A tag cut in two by the end of a paragraph is text, and the box stays as it is written.</summary>
	[Fact]
	public void Compose_PlaceholderSplitAcrossParagraphBoundary_StaysAsWritten()
	{
		var shape = ShapeWithParagraphs(
			["Hello {{"],
			["name}}!"]);

		_composer.Compose(shape, Values(("name", "World")));

		shape.ParagraphTexts.Should().Equal("Hello {{", "name}}!");
	}

	/// <summary>A tag cut in two stays as it is written beside a placeholder that is filled.</summary>
	/// <param name="first">The text parts of the first paragraph.</param>
	/// <param name="second">The text part of the second paragraph.</param>
	[Theory]
	[InlineData("{{{na", "me}}}")]
	[InlineData("{{#na", "me}}")]
	public void Compose_TagCutByAParagraphBesideAValue_FillsOnlyTheWholeTag(string first, string second)
	{
		var shape = ShapeWithParagraphs(["{{{name}}} ", first], [second]);

		_composer.Compose(shape, Values(("name", "World")));

		shape.ParagraphTexts.Should().Equal("World " + first, second);
	}

	/// <summary>A comment over two paragraphs shows nothing.</summary>
	[Fact]
	public void Compose_CommentAcrossParagraphs_ShowsNothing()
	{
		var shape = ShapeWithParagraphs(["{{{name}}}{{! a note"], ["second line }}!"]);

		_composer.Compose(shape, Values(("name", "World")));

		shape.AllText.Should().Be("World!");
	}

	/// <summary>A comment over a line break shows nothing.</summary>
	[Fact]
	public void Compose_CommentOverALineBreak_ShowsNothing()
	{
		var shape = ShapeWithParagraphs(["{{{name}}}{{! a note", "\v", "second line }}!"]);

		_composer.Compose(shape, Values(("name", "World")));

		shape.AllText.Should().Be("World!");
	}

	/// <summary>A tag cut in two by a line break is text.</summary>
	[Fact]
	public void Compose_TagCutByALineBreak_StaysAsWritten()
	{
		var shape = ShapeWithParagraphs(["{{{name}}} {{{na", "\v", "me}}}"]);

		_composer.Compose(shape, Values(("name", "World")));

		shape.ParagraphTexts.Should().Equal("World {{{na\vme}}}");
	}

	#endregion

	#region Blocks — edge cases

	/// <summary>A block of a blank value disappears with every paragraph it spans.</summary>
	[Fact]
	public void Compose_BlockWithBlankValue_ProducesNoParagraphs()
	{
		var shape = ShapeWithParagraphs(
			["{{#items}}"],
			["item: {{.}}"],
			["{{/items}}"]);

		_composer.Compose(shape, Values(("items", "")));

		shape.ParagraphCount.Should().Be(0);
	}

	/// <summary>A sign inside three braces is part of the name, as in a column called <c>#STT</c>.</summary>
	[Theory]
	[InlineData("#STT")]
	[InlineData("^STT")]
	[InlineData("/STT")]
	public void Compose_NameStartingWithASignInThreeBraces_IsReplaced(string name)
	{
		var shape = ShapeWithParagraphs([$"No. {{{{{{{name}}}}}}}"]);

		_composer.Compose(shape, Values((name, "7")));

		shape.ParagraphTexts.Should().Equal("No. 7");
	}

	/// <summary>A block tag with a stray brace in its name is no tag, so it stays beside a placeholder that is filled.</summary>
	[Theory]
	[InlineData("{{#a{b}}")]
	[InlineData("{{/a}b}}")]
	public void Compose_BlockTagWithAStrayBrace_StaysAsWritten(string tag)
	{
		var shape = ShapeWithParagraphs([$"{tag} Hello {{{{name}}}}"]);

		_composer.Compose(shape, Values(("name", "An")));

		shape.ParagraphTexts.Should().Equal($"{tag} Hello An");
	}

	/// <summary>A brace too many does not hide where a tag starts or ends, and stays on the slide.</summary>
	[Theory]
	[InlineData("{{{#none}} a}}} b {{/none}}", "{")]
	[InlineData("{{#none}}x{{{/none}} a}}}", " a}}}")]
	[InlineData("{{{{name}}}}", "{An}")]
	[InlineData("{{{! a } b }}}{{! {c} }}{{name}}", "An")]
	public void Compose_StrayBraceBesideATag_IsKept(string text, string expected)
	{
		var shape = ShapeWithParagraphs([text]);

		_composer.Compose(shape, Values(("name", "An"), ("none", "")));

		shape.AllText.Should().Be(expected);
	}

	/// <summary>A value with commas is one text, beside its block as well as in it.</summary>
	[Fact]
	public void Compose_ValueWithCommasBesideItsBlock_IsShownAsWritten()
	{
		var shape = ShapeWithParagraphs(["{{{items}}}{{#items}} ({{.}}){{/items}}{{^items}}none{{/items}}"]);

		_composer.Compose(shape, Values(("items", "a, b, c")));

		shape.ParagraphTexts.Should().Equal("a, b, c (a, b, c)");
	}

	/// <summary>A block inside a block that spans paragraphs shows its text once.</summary>
	[Fact]
	public void Compose_NestedBlocks_ShowTheirTextOnce()
	{
		var shape = ShapeWithParagraphs(
			["{{#outer}}"],
			["{{#inner}}{{.}}{{/inner}}"],
			["{{/outer}}"]);

		_composer.Compose(shape, Values(("outer", "x,y"), ("inner", "a,b")));

		shape.ParagraphTexts.Should().Equal("a,b");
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
	public override string DisplayText => string.Join('\r', _paragraphs.Select(p => p.AllText()));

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