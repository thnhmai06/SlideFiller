/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Workflows.Tests
 * File: SlideKeptTests.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Security.Cryptography;
using System.Text;
using System.Xml.Linq;
using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Validation;
using FluentAssertions;
using SlideFiller.Domain.Documents.Presentations;
using SlideFiller.Domain.Documents.Workbooks;
using SlideFiller.Domain.Generation.Pictures;
using SlideFiller.Domain.Generation.Recipes;
using SlideFiller.Domain.Images.Cropping;
using SlideFiller.Domain.Workflows.Control;
using Xunit;
using P = DocumentFormat.OpenXml.Presentation;

namespace SlideFiller.Infrastructure.Workflows.Tests.Integration;

/// <summary>What a slide that a run makes keeps from the template slide.</summary>
[Trait("Category", "Integration")]
public sealed class SlideKeptTests : IDisposable
{
	private const string Relationship = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

	private const string Namespaces =
		"""xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" """;

	private static readonly XNamespace A = "http://schemas.openxmlformats.org/drawingml/2006/main";
	private static readonly XNamespace Presentation = "http://schemas.openxmlformats.org/presentationml/2006/main";
	private static readonly string[] Names = ["Ann", "Bo"];

	// Shapes without anything a row fills.
	private static readonly string[] Untouched =
	[
		"Logo", "Stamp", "Static group", "Static table", "Chart", "Art", "Site", "Movie", "Line"
	];

	private readonly CompileFiles _files = new();

	/// <inheritdoc />
	public void Dispose()
	{
		_files.Dispose();
	}

	/// <summary>
	///     Each slide of a run keeps the transition, the animations, the static shapes and what they point to, the layout, the
	///     chart, the SmartArt, the media and the links of the template slide, and has its texts, notes and picture filled.
	///     A link to another slide is left out.
	/// </summary>
	[Fact]
	public async Task Run_SlideWithEveryKindOfContent_KeepsItAndFillsTheRest()
	{
		var template = Template();

		var (output, _) = await RunAsync(template, "Photo");

		using var source = PresentationDocument.Open(template, false);
		using var made = PresentationDocument.Open(output, false);
		var original = Slides(source)[0];
		var slides = Slides(made);
		slides.Should().HaveCount(2);
		Errors(made).Except(Errors(source)).Should().BeEmpty("only the errors of the template itself may remain");

		var expected = Meaning(original);
		for (var i = 0; i < 2; i++)
		{
			var slide = slides[i];
			var actual = Meaning(slide);
			var name = Names[i];

			slide.SlideLayoutPart!.Uri.Should().Be(original.SlideLayoutPart!.Uri);
			slide.SlideLayoutPart.SlideMasterPart!.Uri.Should().Be(original.SlideLayoutPart.SlideMasterPart!.Uri);

			// Transition, inside its AlternateContent, animations and colour map.
			Outside(actual).Should().Equal(Outside(expected));
			Shapes(actual).Select(NameOf).Should().Equal(Shapes(expected).Select(NameOf));
			actual.Descendants(Presentation + "spTgt").Select(target => (string?)target.Attribute("spid")).Should()
				.OnlyContain(id => actual.Descendants(Presentation + "cNvPr").Any(p => (string?)p.Attribute("id") == id));

			foreach (var untouched in Untouched)
				Shape(actual, untouched).Should().Be(Shape(expected, untouched));

			Text(Named(actual, "Title")).Should().Be($"Hello {name}");
			Text(Named(actual, "Group")).Should().Be($"In {name}");
			Text(Named(actual, "Table")).Should().Be($"Cell {name}");
			Text(Named(actual, "Newer")).Should().Be($"New {name}Old {name}");
			// The static picture inside the filled group.
			Named(actual, "Group").Descendants(Presentation + "pic").Single().ToString().Should()
				.Be(Named(expected, "Group").Descendants(Presentation + "pic").Single().ToString());

			var photo = (string)Named(actual, "Photo").Descendants(A + "blip").Single()
				.Attribute(XNamespace.Get(Relationship) + "embed")!;
			photo.Should().NotBe((string)Named(expected, "Photo").Descendants(A + "blip").Single()
				.Attribute(XNamespace.Get(Relationship) + "embed")!);
			Named(actual, "Photo").Element(Presentation + "spPr")!.ToString().Should()
				.Be(Named(expected, "Photo").Element(Presentation + "spPr")!.ToString());

			// The link to slide 2 is left out, on the shape that had it.
			Named(actual, "Jump").Descendants(A + "hlinkClick").Should().BeEmpty();

			Text(XElement.Parse(Read(slide.NotesSlidePart!))).Should().Contain($"Note {name}");
			slide.NotesSlidePart!.NotesMasterPart.Should().NotBeNull();

			var chart = slide.ChartParts.Single();
			XNode.DeepEquals(XElement.Parse(Read(chart)), XElement.Parse(Read(original.ChartParts.Single()))).Should().BeTrue();
			chart.EmbeddedPackagePart.Should().NotBeNull();

			Text(XElement.Parse(Read(slide.DiagramDataParts.Single()))).Should().Contain($"Art {name}");
			slide.DiagramLayoutDefinitionParts.Should().ContainSingle();
			slide.DiagramStyleParts.Should().ContainSingle();
			slide.DiagramColorsParts.Should().ContainSingle();
		}

		slides.SelectMany(slide => slide.ChartParts).Select(chart => chart.Uri).Should().OnlyHaveUniqueItems();
		slides.Select(slide => slide.NotesSlidePart!.Uri).Should().OnlyHaveUniqueItems();
	}

	/// <summary>
	///     A rule bound to shapes finds them as it did when the whole slide was read: one that has no picture is warned
	///     about once and left alone, and of two shapes with one name the one with a picture is filled.
	/// </summary>
	[Fact]
	public async Task Run_RuleOnShapesWithoutAPicture_WarnsOnceAndFillsTheOneThatHasOne()
	{
		var template = Template(TextShape(21, "Twin", "Stays") + Picture(22, "Twin", "rId3"));

		var (output, log) = await RunAsync(template, "Photo", "Twin", "Site");

		log.Split('\n').Count(line => line.Contains("Site")).Should().Be(1, log);
		log.Split('\n').Should().NotContain(line => line.Contains("Twin") && line.Contains("Warning"), log);
		using var source = PresentationDocument.Open(template, false);
		using var made = PresentationDocument.Open(output, false);
		var expected = Meaning(Slides(source)[0]);
		foreach (var slide in Slides(made))
		{
			var actual = Meaning(slide);
			Shape(actual, "Site").Should().Be(Shape(expected, "Site"));
			var twins = Shapes(actual).Where(shape => NameOf(shape) == "Twin").ToList();
			var before = Shapes(expected).Where(shape => NameOf(shape) == "Twin").ToList();
			twins[0].ToString().Should().Be(before[0].ToString());
			Embedded(twins[1]).Should().NotBe(Embedded(before[1]));
		}
	}

	private static string Embedded(XElement shape)
	{
		return (string)shape.Descendants(A + "blip").Single().Attribute(XNamespace.Get(Relationship) + "embed")!;
	}

	#region Run

	private async Task<(string Output, string Log)> RunAsync(string template, params string[] pictured)
	{
		var photo = Path.Combine(_files.Root, "photo.png");
		using (var black = NetVips.Image.Black(60, 40, 3))
		using (var picture = black.Copy(interpretation: NetVips.Enums.Interpretation.Srgb))
		{
			picture.WriteToFile(photo);
		}

		var book = _files.Write("people.csv", $"name,photo\n{Names[0]},{photo}\n{Names[1]},{photo}\n");
		var output = Path.Combine(_files.Root, "made.pptx");
		await using var harness = new WorkflowTestHarness();
		var spec = harness.BuildSpec(outputPath: output) with
		{
			Source = new WorksheetSource(new WorkbookIdentifier(book), new WorksheetIdentifier("people"), null, null),
			Template = new PresentationSource(new PresentationIdentifier(template), new SlideIdentifier(1)),
			TextInstructions = [new TextInstruction(new HashSet<string> { "name" }, [new ColumnIdentifier("name")])],
			ImageInstructions =
			[
				.. pictured.Select(shape => new ImageInstruction(new HashSet<ShapeIdentifier> { new(shape) },
					[new ColumnIdentifier("photo")],
					new ImageEditInstruction([new AnchorOption { Type = AnchorType.Image }])))
			],
			FillNotes = true,
			AllowLocalPaths = true
		};
		var workflow = await harness.StartAsync([spec]);
		await harness.IdleAsync();
		var log = harness.ReadLog(workflow.Name);
		workflow.Status.Should().Be(Status.Complete, log);
		return (output, log);
	}

	#endregion

	#region Reading

	private static List<SlidePart> Slides(PresentationDocument file)
	{
		var part = file.PresentationPart!;
		return part.Presentation!.SlideIdList!.Elements<P.SlideId>()
			.Select(id => (SlidePart)part.GetPartById(id.RelationshipId!)).ToList();
	}

	// The XML of a slide with every relationship id replaced by what it points to, so ids do not matter.
	private static XElement Meaning(SlidePart slide)
	{
		var root = XElement.Parse(Read(slide));
		var targets = slide.Parts.ToDictionary(pair => pair.RelationshipId, pair => Hash(pair.OpenXmlPart));
		foreach (var link in slide.HyperlinkRelationships) targets[link.Id] = link.Uri.ToString();
		foreach (var media in slide.DataPartReferenceRelationships)
		{
			using var stream = media.DataPart.GetStream();
			targets[media.Id] = Convert.ToHexString(SHA256.HashData(stream));
		}

		foreach (var element in root.DescendantsAndSelf().ToList())
		{
			element.Attributes().Where(attribute => attribute.IsNamespaceDeclaration).Remove();
			// "<a></a>" and "<a/>" mean the same.
			if (!element.Nodes().Any()) element.RemoveNodes();
			foreach (var attribute in element.Attributes()
				         .Where(attribute => attribute.Name.NamespaceName == Relationship && attribute.Value != ""))
				// The parts a slide owns are compared on their own.
				attribute.Value = element.Name.LocalName is "chart" or "relIds"
					? "own part"
					: targets.GetValueOrDefault(attribute.Value, "missing");
		}

		root.Descendants().Attributes().Where(attribute => attribute.Value == "missing").Should().BeEmpty();
		return root;
	}

	private static string Hash(OpenXmlPart part)
	{
		using var stream = part.GetStream(FileMode.Open, FileAccess.Read);
		return part is SlidePart or NotesSlidePart ? part.GetType().Name : Convert.ToHexString(SHA256.HashData(stream));
	}

	private static string Read(OpenXmlPart part)
	{
		using var reader = new StreamReader(part.GetStream(FileMode.Open, FileAccess.Read), Encoding.UTF8);
		return reader.ReadToEnd();
	}

	private static IEnumerable<string> Outside(XElement slide)
	{
		return slide.Elements().Where(element => element.Name != Presentation + "cSld")
			.Select(element => element.ToString());
	}

	private static IEnumerable<XElement> Shapes(XElement slide)
	{
		return slide.Element(Presentation + "cSld")!.Element(Presentation + "spTree")!.Elements().Skip(2);
	}

	private static string NameOf(XElement shape)
	{
		return (string)shape.Descendants(Presentation + "cNvPr").First().Attribute("name")!;
	}

	private static XElement Named(XElement slide, string name)
	{
		return Shapes(slide).Single(shape => NameOf(shape) == name);
	}

	private static string Shape(XElement slide, string name)
	{
		return Named(slide, name).ToString();
	}

	private static string Text(XElement shape)
	{
		return string.Concat(shape.Descendants(A + "t").Select(text => text.Value));
	}

	private static List<string> Errors(PresentationDocument file)
	{
		return new OpenXmlValidator(FileFormatVersions.Microsoft365).Validate(file)
			.Select(error => $"{error.Part?.GetType().Name} {error.Path?.XPath}: {error.Description}").ToList();
	}

	#endregion

	#region Template

	private string Template(string extra = "")
	{
		var path = _files.Copy("Layouts.pptx", "rich.pptx");
		using var file = PresentationDocument.Open(path, true);
		var slides = Slides(file);
		var slide = slides[0];

		slide.AddPart(slides[1].ChartParts.First(), "rIdChart");
		slide.AddPart(slides[1], "rIdJump");
		slide.AddHyperlinkRelationship(new Uri("https://example.org/"), true, "rIdWeb");

		var movie = file.CreateMediaDataPart("video/mp4", ".mp4");
		using (var content = new MemoryStream([0, 0, 0, 24, 1, 2, 3, 4]))
		{
			movie.FeedData(content);
		}

		slide.AddVideoReferenceRelationship(movie, "rIdVideo");
		slide.AddMediaReferenceRelationship(movie, "rIdMedia");

		const string dgm = "http://schemas.openxmlformats.org/drawingml/2006/diagram";
		Feed(slide.AddNewPart<DiagramDataPart>("rIdData"),
			$"""<dgm:dataModel xmlns:dgm="{dgm}" {Namespaces}><dgm:ptLst><dgm:pt modelId="0" type="doc"/><dgm:pt modelId="1"><dgm:t><a:bodyPr/><a:lstStyle/><a:p><a:r><a:t>Art {Braced("name")}</a:t></a:r></a:p></dgm:t></dgm:pt></dgm:ptLst></dgm:dataModel>""");
		Feed(slide.AddNewPart<DiagramLayoutDefinitionPart>("rIdLayout"),
			$"""<dgm:layoutDef xmlns:dgm="{dgm}"><dgm:layoutNode/></dgm:layoutDef>""");
		Feed(slide.AddNewPart<DiagramStylePart>("rIdStyle"),
			$"""<dgm:styleDef xmlns:dgm="{dgm}"><dgm:styleLbl name="node0"/></dgm:styleDef>""");
		Feed(slide.AddNewPart<DiagramColorsPart>("rIdColors"), $"""<dgm:colorsDef xmlns:dgm="{dgm}"/>""");

		Feed(slide, SlideXml().Replace("</p:spTree>", extra + "</p:spTree>"));
		var notes = slide.NotesSlidePart!;
		Feed(notes, Read(notes).Replace("Say " + Braced("speech") + " to", "Note"));
		return path;
	}

	private static void Feed(OpenXmlPart part, string xml)
	{
		using var content = new MemoryStream(Encoding.UTF8.GetBytes(xml));
		part.FeedData(content);
	}

	private static string Braced(string name)
	{
		return "{{" + name + "}}";
	}

	private static string SlideXml()
	{
		var name = Braced("name");
		return
			$"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sld {Namespaces} xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" mc:Ignorable="p14"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>""" +
			$"""<p:sp><p:nvSpPr><p:cNvPr id="2" name="Title"/><p:cNvSpPr/><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:t>Hello {name}</a:t></a:r></a:p></p:txBody></p:sp>""" +
			Picture(3, "Photo", "rId2") + Picture(4, "Logo", "rId2") + Picture(5, "Stamp", "rId3") +
			Group(6, "Group", TextShape(7, "Inner", $"In {name}") + Picture(8, "Inner picture", "rId3")) +
			Group(9, "Static group", TextShape(10, "Still", "Stays") + Picture(11, "Still picture", "rId2")) +
			Table(12, "Table", $"Cell {name}") + Table(13, "Static table", "Stays") +
			Frame(14, "Chart", "http://schemas.openxmlformats.org/drawingml/2006/chart",
				"""<c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" r:id="rIdChart"/>""") +
			Frame(15, "Art", "http://schemas.openxmlformats.org/drawingml/2006/diagram",
				"""<dgm:relIds xmlns:dgm="http://schemas.openxmlformats.org/drawingml/2006/diagram" r:dm="rIdData" r:lo="rIdLayout" r:qs="rIdStyle" r:cs="rIdColors"/>""") +
			TextShape(16, "Site", "Web", """<a:hlinkClick r:id="rIdWeb"/>""") +
			TextShape(17, "Jump", "Next", """<a:hlinkClick r:id="rIdJump" action="ppaction://hlinksldjump"/>""") +
			"""<p:pic><p:nvPicPr><p:cNvPr id="18" name="Movie"><a:hlinkClick r:id="" action="ppaction://media"/></p:cNvPr><p:cNvPicPr/><p:nvPr><a:videoFile r:link="rIdVideo"/><p:extLst><p:ext uri="{DAA4B4D4-6D71-4841-9C94-3DE7FCFB9230}"><p14:media r:embed="rIdMedia"/></p:ext></p:extLst></p:nvPr></p:nvPicPr><p:blipFill><a:blip r:embed="rId3"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="952500" cy="952500"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>""" +
			"""<p:cxnSp><p:nvCxnSpPr><p:cNvPr id="19" name="Line"/><p:cNvCxnSpPr/><p:nvPr/></p:nvCxnSpPr><p:spPr><a:prstGeom prst="line"><a:avLst/></a:prstGeom></p:spPr></p:cxnSp>""" +
			$"""<mc:AlternateContent><mc:Choice Requires="p14">{TextShape(20, "Newer", $"New {name}")}</mc:Choice><mc:Fallback>{TextShape(20, "Newer", $"Old {name}")}</mc:Fallback></mc:AlternateContent>""" +
			"""</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>""" +
			"""<mc:AlternateContent><mc:Choice Requires="p14"><p:transition spd="slow" p14:dur="2000"><p:fade/></p:transition></mc:Choice><mc:Fallback><p:transition spd="slow"><p:fade/></p:transition></mc:Fallback></mc:AlternateContent>""" +
			"""<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>""" +
			Appear(2, 3) + Appear(4, 4) + Appear(6, 2) +
			"""</p:childTnLst></p:cTn></p:par></p:tnLst></p:timing></p:sld>""";
	}

	private static string Appear(int id, int shape)
	{
		return $"""<p:set><p:cBhvr><p:cTn id="{id}" dur="1" fill="hold"/><p:tgtEl><p:spTgt spid="{shape}"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>""";
	}

	private static string Picture(int id, string name, string relationship)
	{
		return $"""<p:pic><p:nvPicPr><p:cNvPr id="{id}" name="{name}"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="{relationship}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="952500" cy="952500"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>""";
	}

	private static string TextShape(int id, string name, string text, string link = "")
	{
		return $"""<p:sp><p:nvSpPr><p:cNvPr id="{id}" name="{name}">{link}</p:cNvPr><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:t>{text}</a:t></a:r></a:p></p:txBody></p:sp>""";
	}

	private static string Group(int id, string name, string content)
	{
		return $"""<p:grpSp><p:nvGrpSpPr><p:cNvPr id="{id}" name="{name}"/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>{content}</p:grpSp>""";
	}

	private static string Frame(int id, string name, string uri, string content)
	{
		return $"""<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="{id}" name="{name}"/><p:cNvGraphicFramePr/><p:nvPr/></p:nvGraphicFramePr><p:xfrm><a:off x="0" y="0"/><a:ext cx="952500" cy="952500"/></p:xfrm><a:graphic><a:graphicData uri="{uri}">{content}</a:graphicData></a:graphic></p:graphicFrame>""";
	}

	private static string Table(int id, string name, string text)
	{
		return Frame(id, name, "http://schemas.openxmlformats.org/drawingml/2006/table",
			$"""<a:tbl><a:tblGrid><a:gridCol w="952500"/></a:tblGrid><a:tr h="370840"><a:tc><a:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:t>{text}</a:t></a:r></a:p></a:txBody><a:tcPr/></a:tc></a:tr></a:tbl>""");
	}

	#endregion
}
