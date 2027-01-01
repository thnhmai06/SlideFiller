/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Workflows.Tests
 * File: WorksheetFallbackTests.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using FluentAssertions;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using NSubstitute;
using NSubstitute.ExceptionExtensions;
using SlideFiller.Application.Generation.Models;
using SlideFiller.Application.Generation.Services;
using SlideFiller.Application.Images.Ports;
using SlideFiller.Domain.Documents.Presentations;
using SlideFiller.Domain.Documents.Workbooks;
using SlideFiller.Domain.Generation.Jobs;
using SlideFiller.Domain.Generation.Pictures;
using SlideFiller.Domain.Generation.Recipes;
using SlideFiller.Domain.Images.Cropping;
using SlideFiller.Domain.Workflows.Control;
using Xunit;
using Image = SlideFiller.Domain.Images.Image;

namespace SlideFiller.Infrastructure.Workflows.Tests.Integration;

/// <summary>What the log of a run says, and what counts as a warning, when a source gives way to the next one.</summary>
[Trait("Category", "Integration")]
public sealed class WorksheetFallbackTests : IDisposable
{
	private readonly JobFiles _files = new();

	/// <inheritdoc />
	public void Dispose()
	{
		_files.Dispose();
	}

	#region Texts

	/// <summary>A blank or broken first column gives way to the next, which is told without a warning.</summary>
	[Fact]
	public async Task Run_LaterColumnGivesTheText_IsToldWithoutAWarning()
	{
		_files.Cells(["First", "Second", "Third"], ["", "!#N/A", "rec-1"]);
		await using var harness = new WorkflowTestHarness();

		var job = await RunTextAsync(harness, "First", "Second", "Third");

		job.Warnings.Should().Be(JobFiles.Unbound);
		Contents(harness, LogLevel.Warning).Should().BeEmpty();
		Contents(harness, LogLevel.Information).OfType<ItemContent>().Should().Equal(
			new ItemColumnBlank(Provider, "First"), new ItemNextColumn(Provider, "Second"),
			new ItemColumnError(Provider, "Second", "#N/A"), new ItemNextColumn(Provider, "Third"),
			new ItemFilled(Provider, "Third"));
		(await JobFiles.RecordsOn(harness, _files.Output)).Should().Equal("rec-1");
	}

	/// <summary>A placeholder without a text is not what was set up, so it is a warning that names every column.</summary>
	[Fact]
	public async Task Run_TextColumnsBlank_LeavesItEmptyAndWarns()
	{
		_files.Cells(["First", "Second"], ["", ""], ["rec-2", ""]);
		await using var harness = new WorkflowTestHarness();

		var job = await RunTextAsync(harness, "First", "Second");

		job.Warnings.Should().Be(JobFiles.Unbound + 1);
		ShouldBeMissing(Contents(harness, LogLevel.Warning).Should().ContainSingle().Which, Provider,
			LogItemResult.Empty, "First", "Second");
	}

	/// <summary>A blank cell is what a conditional block of the template is for, so it is no warning; an error is.</summary>
	[Fact]
	public async Task Run_NameIsOnlyOfABlock_WarnsOfAnErrorAndNotOfABlankCell()
	{
		_files.Cells(["Provider", "List"], ["rec-1", ""], ["rec-2", "!#N/A"]);
		await using var harness = new WorkflowTestHarness();
		var block = new LogItem(LogItemKind.Text, "DataList");

		await RunAsync(harness, _files.Plan() with
		{
			TextInstructions = [new TextInstruction(new HashSet<string> { "DataList" }, [new ColumnIdentifier("List")])]
		});

		Contents(harness, LogLevel.Information).Should().Contain(new ItemConditional(block));
		ShouldBeMissing(Contents(harness, LogLevel.Warning).Should().ContainSingle().Which, block, LogItemResult.Empty, "List");
	}

	/// <summary>A name without a column is warned of once also when it only opens a block, or stands in one.</summary>
	[Fact]
	public async Task Run_UnboundNameOnlyInABlock_WarnsOnce()
	{
		_files.EditTemplate("Test Info", "{{#Nowhere}}{{Inside}}{{/Nowhere}}");
		_files.Cells(["Provider"], ["rec-1"], ["rec-2"]);
		await using var harness = new WorkflowTestHarness();

		await RunAsync(harness, _files.Plan());

		harness.Announced("fallback").Select(line => line.Content).OfType<ItemUnbound>().Select(told => told.Item.Name)
			.Should().Contain(["Nowhere", "Inside"]).And.OnlyHaveUniqueItems();
	}

	/// <summary>A blank cell in the block of another name is a warning in the rows that show the block, and in no other.</summary>
	[Fact]
	public async Task Run_BlankInsideABlockOfAnotherName_WarnsOnlyWhereTheBlockIsShown()
	{
		_files.EditTemplate("Test Info", "{{^Phone}}Mail: {{Mail}}{{/Phone}}");
		_files.Cells(["Mail", "Phone"], ["", "1"], ["", ""], ["m", ""]);
		await using var harness = new WorkflowTestHarness();

		await RunAsync(harness, _files.Plan() with
		{
			TextInstructions =
			[
				new TextInstruction(new HashSet<string> { "Mail" }, [new ColumnIdentifier("Mail")]),
				new TextInstruction(new HashSet<string> { "Phone" }, [new ColumnIdentifier("Phone")])
			]
		});

		var lines = harness.Announced("fallback").Where(line => line.Level == LogLevel.Warning && line.Content is not ItemUnbound)
			.ToList();
		lines.Should().ContainSingle().Which.At.Should().Contain(at => at.Key == "row" && Equals(at.Value, 2));
		ShouldBeMissing(lines[0].Content!, new LogItem(LogItemKind.Text, "Mail"), LogItemResult.Empty, "Mail");
		Contents(harness, LogLevel.Information).OfType<RowDone>().Select(row => row.Texts).Should()
			.Equal(new FilledShare(2, 2), new FilledShare(1, 2), new FilledShare(2, 2));
	}

	/// <summary>A row is told from its start to its end, and the last line sums it up.</summary>
	[Fact]
	public async Task Run_Row_IsToldFromItsStartToItsEnd()
	{
		_files.Cells(["First", "Other"], ["rec-1", "x"], ["", "x"]);
		await using var harness = new WorkflowTestHarness();

		await RunTextAsync(harness, "First");

		var rows = Contents(harness, LogLevel.Information).Where(content => content is RowStarted or RowDone).ToList();
		rows.Select(content => content.GetType()).Should()
			.Equal(typeof(RowStarted), typeof(RowDone), typeof(RowStarted), typeof(RowDone));
		rows[1].Should().BeEquivalentTo(new { Slide = 1, Texts = new FilledShare(1, 1), Warnings = 0 });
		rows[3].Should().BeEquivalentTo(new { Slide = 2, Texts = new FilledShare(0, 1), Warnings = 1 });
		Contents(harness, LogLevel.Information).OfType<TemplateDone>().Should().ContainSingle()
			.Which.Warnings.Should().Be(JobFiles.Unbound + 1);
	}

	/// <summary>A column that another one stands in for is told once for the worksheet, and is no warning.</summary>
	[Fact]
	public async Task Run_OneColumnIsNotInTheWorksheet_IsToldOnceWithoutAWarning()
	{
		_files.Cells(["Second"], ["rec-1"], ["rec-2"]);
		await using var harness = new WorkflowTestHarness();

		var job = await RunTextAsync(harness, "First", "Second");

		job.Warnings.Should().Be(JobFiles.Unbound);
		var stoodIn = Contents(harness, LogLevel.Information).OfType<ItemStandIn>().Should().ContainSingle().Which;
		stoodIn.Columns.Should().Equal("Second");
		stoodIn.Missing.Should().Equal("First");
	}

	/// <summary>An error of Excel that no column makes good is one warning a row, and is never shown on the slide.</summary>
	[Fact]
	public async Task Run_ErrorInTheCell_LeavesItEmptyAndWarnsOncePerRow()
	{
		_files.Cells(["First", "Second"], ["!#REF!", ""], ["rec-2", ""]);
		await using var harness = new WorkflowTestHarness();

		var job = await RunTextAsync(harness, "First", "Second");

		job.Warnings.Should().Be(JobFiles.Unbound + 1);
		Contents(harness, LogLevel.Warning).Should().ContainSingle().Which.Should().BeOfType<ItemMissing>();
		(await harness.TextsOfAsync(_files.Output, TestContext.Current.CancellationToken)).Should()
			.NotContain(text => text.Contains("#REF!"));
	}

	/// <summary>What someone typed is a text, whatever it looks like.</summary>
	[Fact]
	public async Task Run_TypedTextLooksLikeAnError_IsWritten()
	{
		_files.Cells(["First", "Second"], ["#N/A", "rec-1"]);
		await using var harness = new WorkflowTestHarness();

		var job = await RunTextAsync(harness, "First", "Second");

		job.Warnings.Should().Be(JobFiles.Unbound);
		(await harness.TextsOfAsync(_files.Output, TestContext.Current.CancellationToken)).Should()
			.ContainSingle().Which.Should().Contain("#N/A");
	}

	private Task<WorksheetJob> RunTextAsync(WorkflowTestHarness harness, params string[] columns)
	{
		return RunAsync(harness, _files.Plan() with
		{
			TextInstructions =
			[
				new TextInstruction(new HashSet<string> { "Provider" }, [.. columns.Select(name => new ColumnIdentifier(name))])
			]
		});
	}

	#endregion

	#region Pictures

	/// <summary>A shape without a picture is not what was set up, so it is a warning that names every column.</summary>
	[Fact]
	public async Task Run_PictureColumnsBlank_WarnsOncePerRow()
	{
		_files.Cells(["Provider", "Photo", "Old"], ["rec-1", "", ""], ["rec-2", " ", ""]);
		await using var harness = new WorkflowTestHarness();

		var job = await RunAsync(harness, "Photo", "Old");

		job.Warnings.Should().Be(JobFiles.Unbound + 2);
		var warnings = Contents(harness, LogLevel.Warning);
		warnings.Should().HaveCount(2);
		foreach (var warning in warnings) ShouldBeMissing(warning, Shape, LogItemResult.TemplatePicture, "Photo", "Old");
	}

	/// <summary>A column the worksheet does not have is told once, and not again for every row.</summary>
	[Fact]
	public async Task Run_PictureColumnIsNotInTheWorksheet_WarnsOnce()
	{
		_files.Records(3);
		await using var harness = new WorkflowTestHarness();

		var job = await RunAsync(harness, "Photo");

		job.Warnings.Should().Be(JobFiles.Unbound + 1);
		Contents(harness, LogLevel.Warning).Should().ContainSingle().Which.Should().BeOfType<WorksheetProblem.ColumnNotFound>();
	}

	/// <summary>A source that a later column makes good is told without a warning.</summary>
	[Fact]
	public async Task Run_LaterColumnGivesThePicture_IsToldWithoutAWarning()
	{
		_files.Cells(["Provider", "Photo", "Old"], ["rec-1", "abc", Picture()]);
		await using var harness = new WorkflowTestHarness();

		var job = await RunAsync(harness, "Photo", "Old");

		job.Warnings.Should().Be(JobFiles.Unbound);
		Contents(harness, LogLevel.Information).OfType<ItemContent>().Where(step => step.Item == Shape).Should().StartWith([
			new ItemColumnFailed(Shape, new PictureProblem.NotAPicture("Photo")), new ItemNextColumn(Shape, "Old")
		]).And.EndWith(new ItemFilled(Shape, "Old"));
	}

	/// <summary>Without a face the next crop is used, and the log names the one that found none.</summary>
	[Fact]
	public async Task Run_NoFace_UsesTheNextCropWithoutAWarning()
	{
		_files.Cells(["Provider", "Photo"], ["rec-1", Picture()]);
		await using var harness = new WorkflowTestHarness(services => services.AddSingleton(Faces()));

		var job = await RunAsync(harness, "Photo");

		job.Warnings.Should().Be(JobFiles.Unbound);
		Contents(harness, LogLevel.Information).OfType<ItemContent>().Where(step => step.Item == Shape).Should().Equal(
			new ItemCropSkipped(Shape, Face), new ItemNextCrop(Shape, Middle), new ItemCropped(Shape, Middle),
			new ItemFilled(Shape, "Photo"));
	}

	/// <summary>
	///     A face detector that does not work leaves the pictures to the next crop, and is one warning for the worksheet,
	///     also when it goes on after a pause.
	/// </summary>
	[Theory]
	[InlineData(0)]
	[InlineData(1)]
	public async Task Run_FaceDetectorIsBroken_UsesTheNextCropWithOneWarning(int pauseAfter)
	{
		_files.Cells(["Provider", "Photo"], ["rec-1", Picture()], ["rec-2", Picture()]);
		var faces = Faces();
		faces.DetectAsync(Arg.Any<Image>())
			.ThrowsAsyncForAnyArgs(new FaceDetectorException(true, new InvalidOperationException()));
		await using var harness = new WorkflowTestHarness(services => services.AddSingleton(faces));
		if (pauseAfter > 0) harness.PauseAfter(pauseAfter);

		var workflow = await harness.StartAsync(
		[
			_files.Plan(images:
			[
				new ImageInstruction(new HashSet<ShapeIdentifier> { new("Picture 7") }, [new ColumnIdentifier("Photo")],
					new ImageEditInstruction([Face, Middle]))
			]) with { AllowLocalPaths = true }
		], "fallback");
		await harness.IdleAsync();
		if (pauseAfter > 0)
		{
			workflow.Status.Should().Be(Status.Paused);
			harness.Runtime.Resume([workflow.Name]);
			await harness.IdleAsync();
		}

		workflow.Status.Should().Be(Status.Complete, harness.ReadLog(workflow.Name));
		var job = workflow.Worksheets[0];
		job.Warnings.Should().Be(JobFiles.Unbound + 1);
		Contents(harness, LogLevel.Warning).OfType<WorksheetFacesUnavailable>().Should()
			.Equal(new WorksheetFacesUnavailable(true));
		Contents(harness, LogLevel.Information).OfType<ItemContent>().Where(step => step.Item == Shape).Take(4).Should()
			.Equal(new ItemCropFailed(Shape, Face, true), new ItemNextCrop(Shape, Middle), new ItemCropped(Shape, Middle),
				new ItemFilled(Shape, "Photo"));
	}

	#endregion

	private static readonly LogItem Provider = new(LogItemKind.Text, "Provider");
	private static readonly LogItem Shape = new(LogItemKind.Image, "Picture 7");

	private static void ShouldBeMissing(object content, LogItem item, LogItemResult result, params string[] columns)
	{
		var missing = content.Should().BeOfType<ItemMissing>().Subject;
		missing.Item.Should().Be(item);
		missing.Result.Should().Be(result);
		missing.Columns.Should().Equal(columns);
	}

	private static readonly RoiOption Face = new AnchorOption { Type = AnchorType.Face };
	private static readonly RoiOption Middle = new AnchorOption { Type = AnchorType.Image };

	private static IFaceDetector Faces()
	{
		var faces = Substitute.For<IFaceDetector>();
		faces.DetectAsync(Arg.Any<Image>()).ReturnsForAnyArgs([]);
		return faces;
	}

	private string Picture()
	{
		var path = Path.Combine(_files.Root, "photo.png");
		using var image = NetVips.Image.Black(900, 40, 3).Copy(interpretation: NetVips.Enums.Interpretation.Srgb);
		image.WriteToFile(path);
		return path;
	}

	private Task<WorksheetJob> RunAsync(WorkflowTestHarness harness, params string[] pictures)
	{
		return RunAsync(harness, _files.Plan(images:
		[
			new ImageInstruction(new HashSet<ShapeIdentifier> { new("Picture 7") },
				[.. pictures.Select(name => new ColumnIdentifier(name))], new ImageEditInstruction([Face, Middle]))
		]));
	}

	private static async Task<WorksheetJob> RunAsync(WorkflowTestHarness harness, PresentationPlan plan)
	{
		var workflow = await harness.StartAsync([plan with { AllowLocalPaths = true }], "fallback");
		await harness.IdleAsync();
		workflow.Status.Should().Be(Status.Complete, harness.ReadLog(workflow.Name));
		return workflow.Worksheets[0];
	}

	private static List<object> Contents(WorkflowTestHarness harness, LogLevel level)
	{
		// The template has placeholders no test here is about.
		return
		[
			.. harness.Announced("fallback").Where(line => line.Level == level).Select(line => line.Content).OfType<object>()
				.Where(content => content is not ItemUnbound)
		];
	}
}
