/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Generation
 * File: TextComposer.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Text;
using System.Text.RegularExpressions;
using SlideFiller.Application.Documents.Ports;
using SlideFiller.Domain.Documents.Presentations;

namespace SlideFiller.Application.Generation.Logic;

/// <summary>
///     Renders template placeholders across all paragraphs of a text box. A value takes the formatting of
///     the first letter of its placeholder's name; the text around it keeps its own. A tag whose name has no value,
///     or that a line break or the end of a paragraph cuts in two, is text around it; a comment may
///     be cut and still shows nothing.
/// </summary>
/// <remarks>
///     <para>Algorithm overview:</para>
///     <list type="number">
///         <item>
///             Flatten all TextParts across all paragraphs into a single logical string,
///             tracking where each TextPart starts (PartSpan).
///         </item>
///         <item>
///             Use a two-pointer scan to locate Mustache tag boundaries and classify tags
///             as Renderable (variables) or Structural (blocks).
///         </item>
///         <item>
///             Build a marked template: wrap Renderable tags with unique XML-like markers, put an empty
///             marker where static text goes, so the engine never reads it; inject paragraph-break
///             sentinels; pass Structural tags through.
///         </item>
///         <item>Render the marked template via <see cref="ITemplateEngine" />.</item>
///         <item>Parse the rendered output to extract per-paragraph chunks and per-marker content.</item>
///         <item>
///             Reconstruct the box: for each chunk, create a new paragraph and add each marker's text
///             with the formatting of the TextPart it came from.
///         </item>
///     </list>
/// </remarks>
public sealed partial class TextComposer(ITemplateEngine templateEngine)
{
	#region Public API

	/// <summary>Finds the placeholders whose text is always shown, as opposed to those only in conditional blocks.</summary>
	/// <param name="boxes">The boxes of the template.</param>
	/// <returns>Their names, compared ignoring case.</returns>
	public IReadOnlySet<string> FindShown(IEnumerable<ReadOnlyTextBox> boxes)
	{
		return boxes.SelectMany(box => templateEngine.ScanShown(box.DisplayText))
			.ToHashSet(StringComparer.OrdinalIgnoreCase);
	}

	/// <summary>Finds the placeholders that leave a gap in a row, because they are blank and their block is shown.</summary>
	/// <param name="boxes">The boxes of the template.</param>
	/// <param name="resolvedValue">The values of the row by placeholder name.</param>
	/// <returns>Their names, compared ignoring case.</returns>
	public IReadOnlySet<string> FindMissed(IEnumerable<ReadOnlyTextBox> boxes,
		IReadOnlyDictionary<string, string> resolvedValue)
	{
		return boxes.SelectMany(box => templateEngine.ScanMissed(box.DisplayText, resolvedValue))
			.ToHashSet(StringComparer.OrdinalIgnoreCase);
	}

	/// <summary>
	///     Renders all template placeholders in the given text box, replacing them with values
	///     from <paramref name="resolvedValue" /> each with the formatting of the first letter of its name.
	/// </summary>
	/// <param name="box">The box whose paragraphs will be processed.</param>
	/// <param name="resolvedValue">A dictionary mapping placeholder names to their resolved string values.</param>
	public void Compose(TextBox box, IReadOnlyDictionary<string, string> resolvedValue)
	{
		if (box.ParagraphCount == 0) return;

		var (flat, partSpans, paraEnds) = FlattenBox(box);
		if (string.IsNullOrWhiteSpace(flat)) return;
		// Also when a block and its end do not match: the tags kept below would hide that from the engine.
		if (templateEngine.Render(box.DisplayText, resolvedValue) == box.DisplayText) return;

		var names = resolvedValue.Keys.ToHashSet(StringComparer.OrdinalIgnoreCase);
		var segments = ScanSegments(flat, partSpans, paraEnds, names);
		if (segments.TrueForAll(segment => segment.Kind == SegmentKind.StaticText)) return;

		var (markedTemplate, markerMap) = BuildMarkedTemplate(flat, segments, partSpans, paraEnds);
		var rendered = templateEngine.Render(markedTemplate, resolvedValue);
		if (rendered == markedTemplate) return;
		var validParaIndices = paraEnds.Select(e => e.ParagraphIndex).ToHashSet();
		var chunks = ParseChunks(rendered, markerMap, validParaIndices);
		var blankParagraphs = paraEnds
			.Where((end, i) => end.Position == (i == 0 ? 0 : paraEnds[i - 1].Position))
			.Select(end => end.ParagraphIndex)
			.ToHashSet();
		ReconstructBox(box, chunks, markerMap, blankParagraphs);
	}

	#endregion

	#region Step 1: Flatten

	/// <summary>
	///     Flattens the hierarchical structure of the box into a single string, while also mapping
	///     text parts and paragraph ends to their corresponding positions in the flat representation.
	/// </summary>
	/// <param name="box">The box containing paragraphs and text parts to be flattened.</param>
	/// <returns>
	///     A tuple containing:
	///     - A string representing the concatenated text of all paragraphs and text parts.
	///     - A read-only list mapping text parts to their positions in the flat string.
	///     - A read-only list indicating the end positions of each paragraph in the flat string.
	/// </returns>
	private static (string Flat, IReadOnlyList<PartSpan> PartSpans, IReadOnlyList<ParagraphEnd> Ends)
		FlattenBox(TextBox box)
	{
		var sb = new StringBuilder();
		var spans = new List<PartSpan>();
		var ends = new List<ParagraphEnd>();
		var paraIndex = 0;

		foreach (var para in box.Paragraphs)
		{
			foreach (var part in para.TextParts)
			{
				var text = part.Text;
				if (text.Length > 0)
					spans.Add(new PartSpan(part, sb.Length));
				sb.Append(text);
			}

			ends.Add(new ParagraphEnd(paraIndex, sb.Length));
			paraIndex++;
		}

		return (sb.ToString(), spans, ends);
	}

	#endregion

	#region Step 3: Format of a segment

	/// <summary>
	///     Finds the text part whose formatting a segment takes: static text lies in one part, a tag takes
	///     the part of the first letter of its name.
	/// </summary>
	/// <param name="segment">The static text or placeholder.</param>
	/// <param name="partSpans">The text parts by their position in the flat string.</param>
	/// <returns>The text part to copy the formatting from.</returns>
	private static TextPart FindSource(FlatSegment segment, IReadOnlyList<PartSpan> partSpans)
	{
		var position = segment.Start;
		if (segment.Kind == SegmentKind.RenderableTag)
			position += segment.Content.TakeWhile(c => c is '{' or '&' || char.IsWhiteSpace(c)).Count();

		return partSpans.Last(span => span.GlobalStart <= position).Source;
	}

	#endregion

	#region Step 4: Build marked template

	/// <summary>
	///     Constructs a marked template string and a corresponding marker map based on the flattened box,
	///     detected segments, part spans, and paragraph ends. The marked template replaces segment contents
	///     with uniquely identifiable markers, allowing later reconstruction of text parts.
	/// </summary>
	/// <param name="flat">The flattened string representation of the box's content.</param>
	/// <param name="segments">A list of contiguous segments detected in the flattened string.</param>
	/// <param name="partSpans">
	///     A list of part spans indicating the mapping of text parts to their positions in the flattened
	///     string.
	/// </param>
	/// <param name="paraEnds">A list of positions marking the ends of paragraphs in the flattened string.</param>
	/// <returns>
	///     A tuple containing the marked template string and a dictionary mapping unique marker IDs
	///     to the text part each takes its formatting from.
	/// </returns>
	private static (string MarkedTemplate, Dictionary<string, Marker> MarkerMap)
		BuildMarkedTemplate(
			string flat,
			IReadOnlyList<FlatSegment> segments,
			IReadOnlyList<PartSpan> partSpans,
			IReadOnlyList<ParagraphEnd> paraEnds)
	{
		var sb = new StringBuilder();
		var markerMap = new Dictionary<string, Marker>();
		var pbIdx = 0;

		foreach (var seg in segments)
		{
			FlushBreaks(seg.Start);

			if (seg.Kind == SegmentKind.StructuralTag)
			{
				sb.Append(seg.Content);
				continue;
			}

			var id = $"m{Guid.NewGuid():N}";
			var isStatic = seg.Kind == SegmentKind.StaticText;
			markerMap[id] = new Marker(FindSource(seg, partSpans), isStatic ? seg.Content : null);
			sb.Append('<').Append(id).Append('>')
				.Append(isStatic ? "" : seg.Content)
				.Append("</").Append(id).Append('>');
		}

		FlushBreaks(flat.Length);
		return (sb.ToString(), markerMap);

		void FlushBreaks(int upToPosition)
		{
			while (pbIdx < paraEnds.Count && paraEnds[pbIdx].Position <= upToPosition)
				sb.Append($"<pb_{paraEnds[pbIdx++].ParagraphIndex}/>");
		}
	}

	#endregion

	#region Step 2: Two-pointer segment scan

	/// <summary>
	///     Scans the input string for contiguous segments and categorizes them
	///     based on the content and structure of the text, such as static text
	///     or tags.
	/// </summary>
	/// <param name="flat">The input string to scan and segmentize.</param>
	/// <param name="partSpans">
	///     The text parts: static text is cut where one starts, so also between paragraphs; a tag is not.
	/// </param>
	/// <param name="paraEnds">The ends of the paragraphs, which only a comment goes over.</param>
	/// <param name="names">The names that have a value, compared ignoring case. The tags of others are static text.</param>
	/// <returns>
	///     A list of segments, where each segment contains metadata
	///     like start position, length, content, and categorization (e.g.,
	///     static text or tag).
	/// </returns>
	private static List<FlatSegment> ScanSegments(string flat, IReadOnlyList<PartSpan> partSpans,
		IReadOnlyList<ParagraphEnd> paraEnds, IReadOnlySet<string> names)
	{
		var segments = new List<FlatSegment>();
		var blocks = new Stack<bool>();
		var i = 0;
		var lastEnd = 0;

		while (i < flat.Length)
		{
			if (flat[i] != '{' || i + 1 >= flat.Length || flat[i + 1] != '{')
			{
				i++;
				continue;
			}

			var isTriple = i + 2 < flat.Length && flat[i + 2] == '{';
			var closing = isTriple ? "}}}" : "}}";
			var contentStart = i + closing.Length;
			var closeIdx = flat.IndexOf(closing, contentStart, StringComparison.Ordinal);

			// Braces that never close, or only after another tag, are plain text.
			if (closeIdx < 0 || !IsTagContent(flat.AsSpan(contentStart, closeIdx - contentStart)))
			{
				i++;
				continue;
			}

			var tagEnd = closeIdx + closing.Length;
			// Only a comment may be cut by a line break or the end of a paragraph.
			var isComment = flat.AsSpan(contentStart, closeIdx - contentStart).TrimStart().StartsWith('!');
			if (!isComment && (flat.AsSpan(i, tagEnd - i).ContainsAny('\r', '\n', '\v')
			                   || paraEnds.Any(end => end.Position > i && end.Position < tagEnd)))
			{
				i++;
				continue;
			}

			var content = flat[i..tagEnd];
			// A kept tag stays in the static text around it, which keeps the format of each of its parts.
			if (IsKept(content, names, blocks))
			{
				i = tagEnd;
				continue;
			}

			AddStaticText(i);
			segments.Add(new FlatSegment(i, tagEnd - i, content, ClassifyTag(content)));
			lastEnd = i = tagEnd;
		}

		AddStaticText(flat.Length);
		return segments;

		void AddStaticText(int end)
		{
			var start = lastEnd;
			foreach (var position in partSpans.Select(s => s.GlobalStart).Where(p => p > lastEnd && p < end).Append(end))
			{
				if (position > start)
					segments.Add(new FlatSegment(start, position - start, flat[start..position],
						SegmentKind.StaticText));
				start = position;
			}
		}
	}

	/// <summary>
	///     Tells whether the engine reads what stands between two pairs of braces as a tag. Both have to agree on where a
	///     tag starts, or a hidden block takes a marker with it.
	/// </summary>
	/// <param name="content">The text between the braces.</param>
	/// <returns><see langword="true" /> for a comment without a pair of braces, or a name without a brace.</returns>
	private static bool IsTagContent(ReadOnlySpan<char> content)
	{
		return content.TrimStart().StartsWith('!')
			? !content.Contains("{{", StringComparison.Ordinal) && !content.Contains("}}", StringComparison.Ordinal)
			: !content.ContainsAny('{', '}');
	}

	/// <summary>Tells whether a tag stays as written because its name has no value.</summary>
	/// <param name="tag">The tag with its braces.</param>
	/// <param name="names">The names that have a value.</param>
	/// <param name="blocks">For each open block whether its tags stay as written; updated by the tag.</param>
	/// <returns><see langword="true" /> for such a tag; never for a comment.</returns>
	private static bool IsKept(string tag, IReadOnlySet<string> names, Stack<bool> blocks)
	{
		var isRaw = tag.StartsWith("{{{", StringComparison.Ordinal);
		var inner = (isRaw ? tag[3..^3] : tag[2..^2]).Trim();
		if (inner.StartsWith('!')) return false;

		var sign = !isRaw && inner.Length > 0 && "#^&/".Contains(inner[0]) ? inner[0] : ' ';
		if (sign == '/') return blocks.TryPop(out var isOpenerKept) && isOpenerKept;

		var name = sign == ' ' ? inner : inner[1..].Trim();
		var isKept = name == "." ? blocks.TryPeek(out var isAroundKept) && isAroundKept : !names.Contains(name);
		if (sign is '#' or '^') blocks.Push(isKept);
		return isKept;
	}

	/// <summary>
	///     Classifies the type of tag based on its content.
	/// </summary>
	/// <param name="tagContent">The raw content of the tag, including surrounding braces.</param>
	/// <returns>
	///     A <see cref="SegmentKind" /> enum value indicating the type of the tag: either
	///     <see cref="SegmentKind.StructuralTag" /> or <see cref="SegmentKind.RenderableTag" />.
	/// </returns>
	private static SegmentKind ClassifyTag(string tagContent)
	{
		// Three braces hold a name, also one that starts with a sign.
		if (tagContent.StartsWith("{{{", StringComparison.Ordinal)) return SegmentKind.RenderableTag;

		var inner = tagContent.TrimStart('{').TrimEnd('}').Trim();
		return inner.StartsWith('#') || inner.StartsWith('^') || inner.StartsWith('/')
			? SegmentKind.StructuralTag
			: SegmentKind.RenderableTag;
	}

	#endregion

	#region Step 5: Parse rendered output

	/// <summary>
	///     Parses the rendered text into chunks by splitting on paragraph-break sentinels.
	///     Only sentinels with a valid paragraph index and not nested inside a known marker block
	///     are treated as real breaks — any text that merely looks like a sentinel is ignored.
	/// </summary>
	/// <param name="rendered">The rendered text string to be parsed into chunks.</param>
	/// <param name="markerMap">The map of known marker IDs used to locate valid marker ranges.</param>
	/// <param name="validParaIndices">The set of paragraph indices that were actually injected as sentinels.</param>
	/// <returns>A list of tuples, where each tuple contains the paragraph index and the corresponding text chunk.</returns>
	private static List<(int ParaIndex, string Chunk)> ParseChunks(
		string rendered,
		IReadOnlyDictionary<string, Marker> markerMap,
		HashSet<int> validParaIndices)
	{
		// Scan only real marker ranges (same logic as ParseChunkMarkers) so that
		// <pb_N/> sentinels nested inside marker content are never treated as breaks.
		var validMarkerRanges = ScanValidMarkerRanges(rendered, markerMap);

		var result = new List<(int, string)>();
		var lastEnd = 0;

		foreach (Match match in ParagraphBreakRegex.Matches(rendered))
		{
			if (!int.TryParse(match.Groups[1].Value, out var paraIndex) || !validParaIndices.Contains(paraIndex))
				continue; // fake index
			if (IsInsideValidMarker(match.Index)) continue; // nested in marker content

			result.Add((paraIndex, rendered[lastEnd..match.Index]));
			lastEnd = match.Index + match.Length;
		}

		return result;

		bool IsInsideValidMarker(int pos)
		{
			foreach (var (start, end) in validMarkerRanges)
				if (pos >= start && pos < end)
					return true;
			return false;
		}
	}

	/// <summary>
	///     Returns the start/end character ranges of every valid marker block in <paramref name="text" />.
	///     Uses the same linear scan as <see cref="ParseChunkMarkers" /> — no broad regex.
	/// </summary>
	private static List<(int Start, int End)> ScanValidMarkerRanges(
		string text,
		IReadOnlyDictionary<string, Marker> markerMap)
	{
		const int openTagLength = 35;
		var ranges = new List<(int, int)>();
		var i = 0;

		while (i < text.Length)
		{
			if (text[i] != '<' || i + openTagLength > text.Length || text[i + 1] != 'm'
			    || !IsHex32(text, i + 2) || text[i + 34] != '>')
			{
				i++;
				continue;
			}

			var potentialId = string.Concat("m", text.AsSpan(i + 2, 32));
			if (!markerMap.ContainsKey(potentialId))
			{
				i++;
				continue;
			}

			var closingTag = $"</{potentialId}>";
			var contentStart = i + openTagLength;
			var closeIdx = text.IndexOf(closingTag, contentStart, StringComparison.Ordinal);

			if (closeIdx < 0)
			{
				i++;
				continue;
			}

			var end = closeIdx + closingTag.Length;
			ranges.Add((i, end));
			i = end;
		}

		return ranges;
	}

	/// <summary>Returns true if the 32 characters starting at <paramref name="start" /> are all lowercase hex digits.</summary>
	private static bool IsHex32(string text, int start)
	{
		for (var k = start; k < start + 32; k++)
		{
			var c = text[k];
			if (c is (< '0' or > '9') and (< 'a' or > 'f')) return false;
		}

		return true;
	}

	#endregion

	#region Step 6: Reconstruct

	/// <summary>
	///     Reconstructs the box by mapping processed text chunks back to paragraphs and markers within the box.
	/// </summary>
	/// <param name="box">
	///     The box to be reconstructed. Represents the target of the reconstruction process and will be modified
	///     by adding new paragraphs based on the provided chunks.
	/// </param>
	/// <param name="chunks">
	///     A read-only list of tuples where each tuple contains a paragraph index and a corresponding chunk of processed text.
	///     These chunks represent the text content to be added back to paragraphs in the box.
	/// </param>
	/// <param name="markerMap">
	///     The markers by their ID, each with the text part its content takes the formatting from.
	/// </param>
	/// <param name="blankParagraphs">The paragraphs without text in the template: they are spacing, so they are kept.</param>
	private static void ReconstructBox(
		TextBox box,
		IReadOnlyList<(int ParaIndex, string Chunk)> chunks,
		Dictionary<string, Marker> markerMap,
		HashSet<int> blankParagraphs)
	{
		var sources = box.Paragraphs.ToList();
		box.ClearParagraph();

		foreach (var (paraIndex, chunk) in chunks)
		{
			var para = blankParagraphs.Contains(paraIndex) ? box.AddParagraph(sources[paraIndex]) : null;

			foreach (var (id, rendered) in ParseChunkMarkers(chunk, markerMap))
			{
				var marker = markerMap[id];
				var content = marker.StaticText ?? rendered;
				if (content.Length == 0) continue;
				para ??= box.AddParagraph(sources[paraIndex]);

				para.AddTextPart(marker.Source).Text = content;
			}
		}
	}

	/// <summary>
	///     Linearly scans a chunk string and yields only marker blocks whose IDs exist in
	///     <paramref name="markerMap" />. Text that merely looks like a marker but has an unknown
	///     ID is treated as literal content and skipped transparently.
	/// </summary>
	private static IEnumerable<(string Id, string Content)> ParseChunkMarkers(
		string chunk,
		IReadOnlyDictionary<string, Marker> markerMap)
	{
		// Opening tag layout: '<' + 'm' + 32 hex chars + '>' = 35 characters.
		const int openTagLength = 35;
		var i = 0;

		while (i < chunk.Length)
		{
			if (chunk[i] != '<' || i + openTagLength > chunk.Length || chunk[i + 1] != 'm')
			{
				i++;
				continue;
			}

			// Extract the candidate ID ("m" + 32 hex chars) only after validating hex digits.
			if (!IsHex32(chunk, i + 2) || chunk[i + 34] != '>')
			{
				i++;
				continue;
			}

			var potentialId = string.Concat("m", chunk.AsSpan(i + 2, 32));

			if (!markerMap.ContainsKey(potentialId))
			{
				i++;
				continue;
			}

			var contentStart = i + openTagLength;
			var closingTag = $"</{potentialId}>";
			var closeIdx = chunk.IndexOf(closingTag, contentStart, StringComparison.Ordinal);

			if (closeIdx < 0)
			{
				i++;
				continue;
			}

			yield return (potentialId, chunk[contentStart..closeIdx]);
			i = closeIdx + closingTag.Length;
		}
	}

	#endregion

	#region Internal data structures

	/// <summary>
	///     Represents a span of text originating from a specific text part within a paragraph,
	///     providing its position within a flattened text structure.
	/// </summary>
	/// <remarks>
	///     A <c>PartSpan</c> describes a segment of text extracted from an <see cref="TextPart" />.
	///     It is used to map portions of text within a flattened representation back to their
	///     original sources during text transformations, ensuring that formatting and structure
	///     are preserved when reconstructing boxes or paragraphs.
	/// </remarks>
	private record PartSpan(TextPart Source, int GlobalStart);

	/// <summary>
	///     Represents the positional endpoint of a paragraph within a flattened text structure,
	///     combining the paragraph's index and the cumulative character position at the paragraph's end.
	/// </summary>
	/// <remarks>
	///     Instances of this record are created during text flattening and are used to identify
	///     the boundaries of paragraphs for further processing and reconstruction tasks.
	/// </remarks>
	private record ParagraphEnd(int ParagraphIndex, int Position);

	/// <summary>
	///     Represents the different types of text segments that can be identified within
	///     a flattened template string.
	/// </summary>
	/// <remarks>
	///     This enum is used to classify contiguous portions of text within a template
	///     during parsing, allowing for differentiation between static text, renderable
	///     placeholders, and structural elements.
	/// </remarks>
	private enum SegmentKind
	{
		/// <summary>
		///     Static text segments that are neither placeholders nor structural elements.
		/// </summary>
		StaticText,

		/// <summary>
		///     Placeholders that can be replaced with dynamic content.
		/// </summary>
		RenderableTag,

		/// <summary>
		///     Tags that represent control structures, such as blocks.
		/// </summary>
		StructuralTag
	}

	/// <summary>
	///     Represents a contiguous segment derived from a flattened text string,
	///     capturing its start position, length, content, and classification.
	/// </summary>
	/// <remarks>
	///     FlatSegment serves as a building block for parsing and analyzing templates
	///     by breaking a logical input string into distinct parts: static text,
	///     renderable tags, or structural tags. Each segment identifies its position
	///     and size, facilitating structured reconstruction or processing of the text.
	/// </remarks>
	private record FlatSegment(int Start, int Length, string Content, SegmentKind Kind);

	/// <summary>Represents what a marker in the template stands for.</summary>
	/// <param name="Source">The text part whose formatting the text takes.</param>
	/// <param name="StaticText">The text of a static segment; <see langword="null" /> when the engine renders it.</param>
	private record Marker(TextPart Source, string? StaticText);

	#endregion

	#region Compiled regexes

	// Matches <pb_N/> paragraph-break sentinels injected by BuildMarkedTemplate.
	private static readonly Regex ParagraphBreakRegex = ParagraphBreakPattern();

	[GeneratedRegex(@"<pb_(\d+)/>", RegexOptions.Compiled)]
	private static partial Regex ParagraphBreakPattern();

	#endregion
}