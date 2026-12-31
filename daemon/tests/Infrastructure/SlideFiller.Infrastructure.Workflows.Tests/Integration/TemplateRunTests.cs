/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Workflows.Tests
 * File: TemplateRunTests.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Text.Json;
using FluentAssertions;
using SlideFiller.Application.Generation.Services;
using SlideFiller.Application.Workflows.Services;
using SlideFiller.Domain.Documents.Workbooks;
using SlideFiller.Domain.Generation.Jobs;
using SlideFiller.Domain.Generation.Recipes;
using SlideFiller.Domain.Workflows.Control;
using SlideFiller.Domain.Workflows.Jobs;
using SlideFiller.Shared;
using Xunit;

namespace SlideFiller.Infrastructure.Workflows.Tests.Integration;

/// <summary>One worksheet under two templates of a run, through the real runtime.</summary>
public sealed class TemplateRunTests : IAsyncDisposable
{
	private const string Run = "run";
	private const string First = "Template/book/A";
	private const string Second = "Layouts/book/A";

	private readonly CheckFiles _files = new();
	private readonly WorkflowTestHarness _harness = new();

	private static CancellationToken Ct => TestContext.Current.CancellationToken;

	/// <inheritdoc />
	public async ValueTask DisposeAsync()
	{
		await _harness.DisposeAsync();
		_files.Dispose();
	}

	/// <summary>
	///     Pausing one of the two leaves the other to finish; after a restart it goes on, and each has its own file,
	///     progress, warnings and log lines.
	/// </summary>
	[Fact]
	public async Task Pause_OneTemplate_LeavesTheOtherAndGoesOnAfterARestart()
	{
		PauseAfterFirstSlide(Second);
		var workflow = await StartAsync();
		await _harness.IdleAsync();

		var (first, second) = (workflow.Worksheets[0], workflow.Worksheets[1]);
		(first.Name, second.Name).Should().Be((First, Second));
		(first.Status, first.State.Saved).Should().Be((Status.Complete, 3));
		(second.Status, second.State.Saved).Should().Be((Status.Paused, 1));
		await _harness.Store.FlushAsync();

		await using var restarted = WorkflowTestHarness.OpenRecoveredOn(_harness);
		await restarted.Runtime.RecoverAsync(Ct);
		var recovered = restarted.Find(Run).Should().BeOfType<GenerationRun>().Subject;
		recovered.Worksheets.Select(job => job.Status).Should().Equal(Status.Complete, Status.Paused);
		restarted.Runtime.Resume([Run]).Should().Equal(Outcome.Accepted);
		await restarted.IdleAsync();

		recovered.Status.Should().Be(Status.Complete, restarted.ReadLog(Run));
		var made = await restarted.TextsOfAsync(first.Plan.PresentationPath, Ct);
		made.Should().HaveCount(3);
		made[0].Should().Contain("Provider").And.Contain("P2");
		var other = await restarted.TextsOfAsync(second.Plan.PresentationPath, Ct);
		other.Should().HaveCount(3);
		other[0].Should().Contain("Hello P2");

		// Each warns of its own slide only: the count and the log lines of one never hold those of the other.
		var warnings = restarted.ReadLog(Run).Split('\n', StringSplitOptions.RemoveEmptyEntries)
			.Select(line => JsonDocument.Parse(line).RootElement)
			.Where(line => line.GetProperty("level").GetString() == "Warning")
			.Select(line => (Template: line.GetProperty("at").GetProperty("template").GetString(),
				Content: line.GetProperty("content").ToString()))
			.ToList();
		warnings.Count(line => line.Template == "Template").Should().Be(recovered.Worksheets[0].Warnings);
		warnings.Count(line => line.Template == "Layouts").Should().Be(recovered.Worksheets[1].Warnings);
		warnings.Where(line => line.Content.Contains("Nope")).Should().ContainSingle()
			.Which.Template.Should().Be("Layouts");
		warnings.Where(line => line.Content.Contains("\"Name\":\"ShouldDownload\"")).Should().ContainSingle()
			.Which.Template.Should().Be("Template");
	}

	/// <summary>Stop and delete reach only the worksheet of the template they name.</summary>
	[Fact]
	public async Task StopAndDelete_OneTemplate_LeaveTheOther()
	{
		PauseAfterFirstSlide(First, Second);
		var workflow = await StartAsync();
		await _harness.IdleAsync();
		var (first, second) = (workflow.Worksheets[0], workflow.Worksheets[1]);

		_harness.Runtime.StopJobs([new JobRef(Run, First)]).Should().Equal(Outcome.Accepted);
		await _harness.IdleAsync();

		(first.Status, second.Status, second.State.Saved).Should().Be((Status.Cancelled, Status.Paused, 1));

		(await _harness.Runtime.DeleteJobsAsync([new JobRef(Run, First)])).Should().Equal(Outcome.Accepted);

		workflow.Worksheets.Should().ContainSingle().Which.Name.Should().Be(Second);
		(second.Status, second.State.Saved).Should().Be((Status.Paused, 1));
	}

	private void PauseAfterFirstSlide(params string[] jobs)
	{
		_harness.Events.On = @event =>
		{
			if (@event is not Application.Generation.Messages.RowProgressed { Status: RowStatus.Done, Slide: 1 } done)
				return;

			var job = $"{done.Template}/{done.Workbook}/{done.Worksheet}";
			if (jobs.Contains(job)) _harness.Runtime.PauseJobs([new JobRef(done.Run, job)]);
		};
	}

	// Worksheet A under a slide of each of two files; the second asks for a column the workbook does not have.
	private async Task<GenerationRun> StartAsync()
	{
		var book = _files.Workbook("book.xlsx", ("A", 3));
		var other = _files.Copy("Layouts.pptx");
		var mapping = CheckFiles.Map(other, 1, CheckFiles.Source(book, "A")) with
		{
			Texts =
			[
				new TextInstruction(new HashSet<string> { "name" }, [new ColumnIdentifier("Provider")]),
				new TextInstruction(new HashSet<string> { "city" }, [new ColumnIdentifier("Nope")])
			]
		};

		(await _harness.Service<IGenerator>()
			.RunAsync(_files.Request(_files.Map(CheckFiles.Source(book, "A")), mapping))).Require();

		return (GenerationRun)_harness.Find(Run)!;
	}
}
