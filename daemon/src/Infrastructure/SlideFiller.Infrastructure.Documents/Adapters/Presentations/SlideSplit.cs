/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Documents
 * File: SlideSplit.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Text;
using System.Xml;
using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Packaging;
using A = DocumentFormat.OpenXml.Drawing;
using P = DocumentFormat.OpenXml.Presentation;

namespace SlideFiller.Infrastructure.Documents.Adapters.Presentations;

/// <summary>
///     A template slide split at the shapes of its tree that have something to fill. The rest of its XML is kept as
///     bytes, the same for every copy, and the slide part holds only those shapes, so that only they are parsed and
///     cloned.
/// </summary>
internal sealed class SlideSplit
{
	private const string Presentation = "http://schemas.openxmlformats.org/presentationml/2006/main";

	// One more than there are filled shapes: what stands before, between and after them.
	private readonly byte[][] _fixed;

	private SlideSplit(byte[][] fixedXml, IReadOnlyList<string> uncopyable, IReadOnlySet<string> relationships)
	{
		_fixed = fixedXml;
		Uncopyable = uncopyable;
		Relationships = relationships;
	}

	/// <summary>What copies of the slide leave out and its reader would miss.</summary>
	public IReadOnlyList<string> Uncopyable { get; }

	/// <summary>The relationships the XML kept as bytes names, which a copy must therefore keep.</summary>
	public IReadOnlySet<string> Relationships { get; }

	/// <summary>
	///     Splits a slide and leaves only the filled shapes in its part, or returns <see langword="null" /> and leaves it
	///     whole when it has no shape tree where one belongs.
	/// </summary>
	public static SlideSplit? Take(SlidePart part)
	{
		var root = part.Slide!;
		if (root.CommonSlideData?.ShapeTree is not { } tree) return null;

		var uncopyable = SlideCopier.FindUncopyable(part);
		SlideCopier.Strip(part, root);
		// XML comments are children too, and Rewrite counts elements only.
		var shapes = tree.ChildElements.Where(child => child is not OpenXmlMiscNode).ToList();
		var filled = shapes.Select(IsFilled).ToList();
		var kept = new HashSet<string>(StringComparer.Ordinal);
		var skipped = shapes.Where((_, i) => filled[i]).ToHashSet<OpenXmlElement>(ReferenceEqualityComparer.Instance);
		var pending = new Stack<OpenXmlElement>([root]);
		while (pending.TryPop(out var element))
		{
			kept.UnionWith(Adapters.Presentations.Relationships.Of(element));
			foreach (var child in element.ChildElements.Where(child => !skipped.Contains(child))) pending.Push(child);
		}

		root.Save();
		part.UnloadRootElement();
		byte[] xml;
		List<(int Start, int End)> marks;
		int first, last;
		using (var source = part.GetStream(FileMode.Open, FileAccess.Read))
		{
			(xml, first, marks, last) = Rewrite(source, filled);
		}

		var fixedXml = new byte[marks.Count + 1][];
		for (var i = 0; i <= marks.Count; i++)
			fixedXml[i] = xml[(i == 0 ? 0 : marks[i - 1].End)..(i == marks.Count ? xml.Length : marks[i].Start)];

		using (var skeleton = new MemoryStream())
		{
			skeleton.Write(xml.AsSpan(0, first));
			foreach (var (start, end) in marks) skeleton.Write(xml.AsSpan(start, end - start));
			skeleton.Write(xml.AsSpan(last));
			skeleton.Position = 0;
			part.FeedData(skeleton);
		}

		return new SlideSplit(fixedXml, uncopyable, kept);
	}

	/// <summary>Writes the whole XML of a copy.</summary>
	/// <param name="target">Where the XML goes.</param>
	/// <param name="filled">The copy of the slide part, which holds the filled shapes only.</param>
	public void Write(Stream target, P.Slide filled)
	{
		var shapes = filled.CommonSlideData!.ShapeTree!.ChildElements;
		if (shapes.Count != _fixed.Length - 1)
			throw new InvalidOperationException(
				$"The slide has {shapes.Count} filled shapes, its template {_fixed.Length - 1}.");
		using var buffer = new MemoryStream();
		// The shapes are written inside a root that declares what the slide declares, so they do not declare it again.
		using var writer = Writer(buffer);
		writer.WriteStartElement(filled.Prefix, filled.LocalName, filled.NamespaceUri);
		foreach (var (prefix, uri) in filled.NamespaceDeclarations) writer.WriteAttributeString("xmlns", prefix, null, uri);
		writer.WriteString(string.Empty);

		var index = 0;
		foreach (var shape in shapes)
		{
			writer.Flush();
			buffer.SetLength(0);
			shape.WriteTo(writer);
			writer.Flush();
			target.Write(_fixed[index++]);
			buffer.WriteTo(target);
		}

		target.Write(_fixed[index]);
	}

	// Whether a row can change something in the element: a text with braces, or a picture.
	private static bool IsFilled(OpenXmlElement shape)
	{
		return shape.Descendants<A.Paragraph>().Any(paragraph =>
			       string.Concat(paragraph.Descendants<A.Text>().Select(text => text.Text)).Contains("{{"))
		       || shape.Descendants<P.ShapeProperties>().Any(properties => properties.GetFirstChild<A.BlipFill>() != null)
		       || shape is P.Picture || shape.Descendants<P.Picture>().Any();
	}

	// Copies the XML and tells where the content of the shape tree and each filled shape in it begin and end.
	private static (byte[] Xml, int First, List<(int Start, int End)> Marks, int Last) Rewrite(Stream source,
		List<bool> filled)
	{
		using var output = new MemoryStream();
		var marks = new List<(int, int)>();
		var first = 0;
		var last = 0;
		using var reader = XmlReader.Create(source);
		using var writer = Writer(output);
		writer.WriteStartDocument(true);
		reader.MoveToContent();
		Walk(0);
		writer.Flush();
		return (output.ToArray(), first, marks, last);

		int Mark()
		{
			// Closes the start tag that is still open.
			writer.WriteString(string.Empty);
			writer.Flush();
			return (int)output.Position;
		}

		// Depth 0 is the slide, 1 its common data, 2 the shape tree.
		void Walk(int depth)
		{
			writer.WriteStartElement(reader.Prefix, reader.LocalName, reader.NamespaceURI);
			writer.WriteAttributes(reader, false);
			var isEmpty = reader.IsEmptyElement;
			reader.Read();
			if (depth == 2) first = Mark();
			var index = 0;
			while (!isEmpty && reader.NodeType != XmlNodeType.EndElement)
				if (depth == 2 && reader.NodeType == XmlNodeType.Element && filled[index++])
				{
					var start = Mark();
					writer.WriteNode(reader, false);
					marks.Add((start, Mark()));
				}
				else if (depth < 2 && reader.NodeType == XmlNodeType.Element && reader.NamespaceURI == Presentation &&
				         reader.LocalName == (depth == 0 ? "cSld" : "spTree"))
				{
					Walk(depth + 1);
				}
				else
				{
					writer.WriteNode(reader, false);
				}

			if (depth == 2) last = Mark();
			writer.WriteFullEndElement();
			if (!isEmpty) reader.Read();
		}
	}

	private static XmlWriter Writer(Stream target)
	{
		return XmlWriter.Create(target, new XmlWriterSettings
		{
			Encoding = new UTF8Encoding(false), NewLineHandling = NewLineHandling.Entitize, CloseOutput = false
		});
	}
}
