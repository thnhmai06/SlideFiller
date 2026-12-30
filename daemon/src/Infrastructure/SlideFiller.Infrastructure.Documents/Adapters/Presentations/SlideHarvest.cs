/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Documents
 * File: SlideHarvest.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Security.Cryptography;
using System.Text;
using System.Xml;
using DocumentFormat.OpenXml.Packaging;

namespace SlideFiller.Infrastructure.Documents.Adapters.Presentations;

/// <summary>A copy of a slide as zip entries, which a presentation file takes as they are.</summary>
/// <param name="Name">The entry of the slide.</param>
/// <param name="Entries">The entries it brings.</param>
/// <param name="Pictures">The entries whose content waits in the working folder, with the file names there.</param>
internal sealed record HarvestedSlide(
	string Name,
	IReadOnlyList<(string Name, string ContentType, Action<Stream> Write)> Entries,
	IReadOnlyList<(string Entry, string Picture)> Pictures);

/// <summary>
///     Turns a slide into zip entries. Every part the slide owns gets a name of its own; layouts and masters keep theirs,
///     which the file has; pictures and media are named after their content, so each is stored once.
/// </summary>
/// <param name="isTaken">Whether the file or what waits for it has an entry of a name.</param>
internal sealed class SlideHarvest(Func<string, bool> isTaken)
{
	private const string Relationships = "http://schemas.openxmlformats.org/package/2006/relationships";
	private const string RelationshipsType = "application/vnd.openxmlformats-package.relationships+xml";

	// By the part of the presentation in memory, so that shared content is read once.
	private readonly Dictionary<object, string> _shared = new(ReferenceEqualityComparer.Instance);

	/// <summary>The parts in memory that went out under another name, which the presentation itself need not have.</summary>
	public HashSet<string> Renamed { get; } = new(StringComparer.OrdinalIgnoreCase);

	public HarvestedSlide Take(SlidePart slide, int number, Action<Stream>? write)
	{
		var entries = new List<(string, string, Action<Stream>)>();
		var pictures = new List<(string, string)>();
		var added = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
		var owned = new Dictionary<OpenXmlPart, string>(ReferenceEqualityComparer.Instance);
		var waiting = new Queue<OpenXmlPart>();
		var name = Own(slide, $"ppt/slides/slide{number}.xml");

		while (waiting.TryDequeue(out var part))
		{
			var from = owned[part];
			var links = new List<(string Id, string Type, string Target, bool IsExternal)>();
			foreach (var pair in part.Parts)
			{
				var child = pair.OpenXmlPart;
				var target = child switch
				{
					SlideLayoutPart or SlideMasterPart or NotesMasterPart => child.Uri.OriginalString.TrimStart('/'),
					ImagePart image => Picture(image),
					_ => owned.GetValueOrDefault(child) ??
					     Own(child, Numbered(child.Uri.OriginalString.TrimStart('/'), number))
				};
				links.Add((pair.RelationshipId, child.RelationshipType, Relative(from, target), false));
			}

			foreach (var link in part.ExternalRelationships)
				links.Add((link.Id, link.RelationshipType, link.Uri.OriginalString, true));
			foreach (var link in part.HyperlinkRelationships)
				links.Add((link.Id, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink",
					link.Uri.OriginalString, link.IsExternal));
			foreach (var link in part.DataPartReferenceRelationships)
				links.Add((link.Id, link.RelationshipType, Relative(from, Media(link.DataPart)), false));

			// Written where it goes, never into the part, which the document keeps also after it is deleted.
			entries.Add((from, part.ContentType, part == slide && write is not null
				? write
				: part.IsRootElementLoaded
					? part.RootElement!.Save
					: Copy(() => part.GetStream(FileMode.Open, FileAccess.Read))));

			if (links.Count > 0)
			{
				var relationships = Write(links);
				entries.Add((RelationshipsName(from), RelationshipsType, target => target.Write(relationships)));
			}
		}

		return new HarvestedSlide(name, entries, pictures);

		string Own(OpenXmlPart part, string candidate)
		{
			while (isTaken(candidate) || !added.Add(candidate)) candidate = Numbered(candidate, number);
			owned[part] = candidate;
			waiting.Enqueue(part);
			return candidate;
		}

		string Picture(ImagePart image)
		{
			// A part is open once at a time.
			string? marked = null;
			using (var content = image.GetStream(FileMode.Open, FileAccess.Read))
			{
				if (content.Length <= LinkedPictures.Longest) marked = LinkedPictures.Read(content);
			}

			if (marked is { } picture)
			{
				var linked = $"ppt/media/sf_{picture}";
				if (!pictures.Contains((linked, picture))) pictures.Add((linked, picture));
				return linked;
			}

			return Shared(image, image.ContentType, image.Uri,
				() => image.GetStream(FileMode.Open, FileAccess.Read));
		}

		string Media(DataPart data)
		{
			return Shared(data, data.ContentType, data.Uri, () => data.GetStream(FileMode.Open, FileAccess.Read));
		}

		string Shared(object part, string type, Uri uri, Func<Stream> open)
		{
			Renamed.Add(uri.OriginalString.TrimStart('/'));
			if (_shared.TryGetValue(part, out var known) && isTaken(known)) return known;

			string shared;
			using (var content = open())
			{
				shared = $"ppt/media/sf_{Convert.ToHexStringLower(SHA256.HashData(content))}" +
				         Path.GetExtension(uri.OriginalString);
			}

			_shared[part] = shared;
			if (!isTaken(shared) && added.Add(shared)) entries.Add((shared, type, Copy(open)));
			return shared;
		}
	}

	private static string Numbered(string name, int number)
	{
		var extension = Path.GetExtension(name);
		return $"{name[..^extension.Length]}_{number}{extension}";
	}

	public static string RelationshipsName(string part)
	{
		var slash = part.LastIndexOf('/');
		return $"{part[..(slash + 1)]}_rels/{part[(slash + 1)..]}.rels";
	}

	private static string Relative(string from, string to)
	{
		var folders = from.Split('/')[..^1];
		var target = to.Split('/');
		var same = 0;
		while (same < folders.Length && same < target.Length - 1 && folders[same] == target[same]) same++;
		return string.Join('/', Enumerable.Repeat("..", folders.Length - same).Concat(target[same..]));
	}

	private static byte[] Write(List<(string Id, string Type, string Target, bool IsExternal)> links)
	{
		using var content = new MemoryStream();
		using (var writer = XmlWriter.Create(content, new XmlWriterSettings { Encoding = new UTF8Encoding(false) }))
		{
			writer.WriteStartDocument(true);
			writer.WriteStartElement("Relationships", Relationships);
			foreach (var (id, type, target, isExternal) in links)
			{
				writer.WriteStartElement("Relationship", Relationships);
				writer.WriteAttributeString("Type", type);
				writer.WriteAttributeString("Target", target);
				if (isExternal) writer.WriteAttributeString("TargetMode", "External");
				writer.WriteAttributeString("Id", id);
				writer.WriteEndElement();
			}

			writer.WriteEndElement();
		}

		return content.ToArray();
	}

	private static Action<Stream> Copy(Func<Stream> open)
	{
		return target =>
		{
			using var content = open();
			content.CopyTo(target);
		};
	}
}
