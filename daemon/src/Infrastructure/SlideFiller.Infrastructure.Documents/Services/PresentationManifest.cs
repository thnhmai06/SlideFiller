/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Documents
 * File: PresentationManifest.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Text;
using System.Xml;
using System.Xml.Linq;
using SlideFiller.Infrastructure.Documents.Adapters.Presentations;

namespace SlideFiller.Infrastructure.Documents.Services;

/// <summary>
///     The three parts of a presentation file that name its slides: the slide list, its relationships and the content
///     types. Adding a slide needs no other part to be read.
/// </summary>
internal sealed class PresentationManifest
{
	private const string Types = "[Content_Types].xml";

	private static readonly XNamespace P = "http://schemas.openxmlformats.org/presentationml/2006/main";
	private static readonly XNamespace P14 = "http://schemas.microsoft.com/office/powerpoint/2010/main";
	private static readonly XNamespace R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
	private static readonly XNamespace Rels = "http://schemas.openxmlformats.org/package/2006/relationships";
	private static readonly XNamespace Content = "http://schemas.openxmlformats.org/package/2006/content-types";

	private readonly string _name;
	private readonly XDocument _presentation;
	private readonly XDocument _relationships;
	private readonly XDocument _types;
	private HashSet<string>? _ids;
	private uint _slideId;
	// Kept and found once, so that adding a slide does not walk all of them.
	private readonly XElement? _section;
	private int _count;

	private PresentationManifest(string name, XDocument presentation, XDocument relationships, XDocument types)
	{
		_name = name;
		_presentation = presentation;
		_relationships = relationships;
		_types = types;
		_count = SlideIds.Count();
		_section = presentation.Root?.Element(P + "extLst")?.Descendants(P14 + "section").LastOrDefault()
			?.Element(P14 + "sldIdLst");
	}

	/// <summary>The entry of the slide list.</summary>
	public string Name => _name;

	private string RelationshipsName => SlideHarvest.RelationshipsName(_name);

	private IEnumerable<XElement> SlideIds => _presentation.Root!.Element(P + "sldIdLst")?.Elements(P + "sldId") ?? [];

	public int SlideCount => _count;

	/// <summary>Reads the manifest of a package, and gives the CRC of its slide list.</summary>
	/// <exception cref="InvalidDataException">The package is no presentation.</exception>
	public static (PresentationManifest Manifest, uint Mark) Read(Stream zip, IReadOnlyCollection<ZipItem> items)
	{
		var entries = new Dictionary<string, ZipItem>(StringComparer.OrdinalIgnoreCase);
		foreach (var item in items) entries[item.Name] = item;

		var main = (string?)Load("_rels/.rels").Root!.Elements(Rels + "Relationship")
			.FirstOrDefault(link => ((string?)link.Attribute("Type"))?.EndsWith("/officeDocument",
				StringComparison.Ordinal) == true)?.Attribute("Target") ?? throw Damaged();
		var name = main.TrimStart('/');
		var manifest = new PresentationManifest(name, Load(name), Load(SlideHarvest.RelationshipsName(name)), Load(Types));
		if (manifest._presentation.Root!.Name != P + "presentation") throw Damaged();
		return (manifest, entries[name].Crc);

		XDocument Load(string entry)
		{
			if (!entries.TryGetValue(entry, out var item)) throw Damaged();
			using var content = ZipDirectory.Open(zip, item);
			return XDocument.Load(content, LoadOptions.PreserveWhitespace);
		}

		static InvalidDataException Damaged()
		{
			return new InvalidDataException("The file is not a presentation.");
		}
	}

	/// <summary>A copy that can be changed without changing this one.</summary>
	public PresentationManifest Clone()
	{
		return new PresentationManifest(_name, new XDocument(_presentation), new XDocument(_relationships),
			new XDocument(_types));
	}

	/// <summary>Whether an entry is one that every save writes again.</summary>
	public bool Rewrites(string entry)
	{
		return entry.Equals(_name, StringComparison.OrdinalIgnoreCase) ||
		       entry.Equals(RelationshipsName, StringComparison.OrdinalIgnoreCase) || entry == Types ||
		       (entry.StartsWith("docProps/", StringComparison.Ordinal) && entry.EndsWith(".xml", StringComparison.Ordinal));
	}

	/// <summary>Puts a slide at the end of the slide list, and into the last section when there are sections.</summary>
	public void AddSlide(string entry)
	{
		var root = _presentation.Root!;
		_ids ??= _relationships.Root!.Elements(Rels + "Relationship").Select(link => (string?)link.Attribute("Id") ?? "")
			.ToHashSet(StringComparer.Ordinal);
		var number = _ids.Count;
		string id;
		do id = $"sfR{number++}";
		while (!_ids.Add(id));

		_relationships.Root!.Add(new XElement(Rels + "Relationship",
			new XAttribute("Type", "http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide"),
			new XAttribute("Target", "/" + entry), new XAttribute("Id", id)));

		var list = root.Element(P + "sldIdLst");
		if (list is null)
		{
			list = new XElement(P + "sldIdLst");
			var before = root.Elements().LastOrDefault(element =>
				element.Name.LocalName is "sldMasterIdLst" or "notesMasterIdLst" or "handoutMasterIdLst");
			if (before is null) root.AddFirst(list);
			else before.AddAfterSelf(list);
		}

		if (_slideId == 0)
			_slideId = SlideIds.Select(slide => (uint)slide.Attribute("id")!).Append(255U).Max();
		var slideId = ++_slideId;
		list.Add(new XElement(P + "sldId", new XAttribute("id", slideId), new XAttribute(R + "id", id)));
		_count++;

		// Once a presentation has sections, every slide belongs to one.
		_section?.Add(new XElement(P14 + "sldId", new XAttribute("id", slideId)));
	}

	/// <summary>Says of which type an entry is.</summary>
	public void AddType(string entry, string contentType)
	{
		if (entry.EndsWith(".rels", StringComparison.Ordinal)) return;

		_types.Root!.Add(new XElement(Content + "Override", new XAttribute("PartName", "/" + entry),
			new XAttribute("ContentType", contentType)));
	}

	/// <summary>The entries of the manifest.</summary>
	public IEnumerable<(string Name, byte[] Content)> Write()
	{
		yield return (Types, Bytes(_types));
		yield return (_name, Bytes(_presentation));
		yield return (RelationshipsName, Bytes(_relationships));

		static byte[] Bytes(XDocument document)
		{
			using var content = new MemoryStream();
			using (var writer = XmlWriter.Create(content, new XmlWriterSettings { Encoding = new UTF8Encoding(false) }))
			{
				document.Save(writer);
			}

			return content.ToArray();
		}
	}
}
