/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Workflows.Tests
 * File: WorkflowLogIntegrationTests.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using FluentAssertions;
using Microsoft.Extensions.Logging;
using SlideFiller.Application.Generation.Models;
using SlideFiller.Application.Workflows.Models;
using SlideFiller.Domain.Documents.Workbooks;
using Xunit;
using SlideFiller.Shared;

namespace SlideFiller.Infrastructure.Workflows.Tests.Integration;

/// <summary>The log of a workflow through the real runtime: what is written, numbered, announced and read back.</summary>
public sealed class WorkflowLogIntegrationTests
{
	private static readonly TimeSpan TestTimeout = TimeSpan.FromSeconds(60);

	private static CancellationToken Ct => TestContext.Current.CancellationToken;

	/// <summary>
	///     Across a pause and a resume the numbers stay contiguous, the events are exactly the entries of the file,
	///     and a client that asks for the log after a number and merges the events misses and doubles nothing.
	/// </summary>
	[Fact(DisplayName = "INTEGRATION: workflow log numbers survive pause and resume, events equal the file")]
	public async Task Log_AcrossPauseAndResume_IsContiguousAndAnnounced()
	{
		await using var harness = new WorkflowTestHarness();
		harness.PauseAfter(10);
		var workflow = await harness.StartAsync([harness.BuildSpec()], "log");

		await harness.IdleAsync();

		harness.Runtime.Resume([workflow.Name]);
		await harness.IdleAsync();

		var file = harness.Announced(workflow.Name);
		file.Select(e => e.Number).Should().Equal(Enumerable.Range(1, file.Count).Select(n => (long)n));
		harness.ReadLog(workflow.Name).Split('\n', StringSplitOptions.RemoveEmptyEntries).Should().HaveCount(file.Count);
		var messages = file.Select(e => e.Message).ToList();
		messages.Should().Contain(m => m.StartsWith("Started", StringComparison.Ordinal)).And.Contain("Paused.")
			.And.Contain("Resumed.").And.Contain(m => m.StartsWith("Read ", StringComparison.Ordinal))
			.And.Contain(m => m.StartsWith("Row done ", StringComparison.Ordinal)).And.Contain(m => m.StartsWith("Saved ", StringComparison.Ordinal));
		file.Where(e => e.Message.StartsWith("Row done ", StringComparison.Ordinal)).Should()
			.OnlyContain(e => e.At.Any(at => at.Key == "worksheet") && e.At.Any(at => at.Key == "row"));
	}

	/// <summary>The line that tells why a job failed belongs to that job and carries the exception.</summary>
	[Fact(DisplayName = "INTEGRATION: a job failure entry carries its job and the error")]
	public async Task Log_FailedJob_CarriesItsJob()
	{
		await using var harness = new WorkflowTestHarness();
		var workflow = await harness.StartAsync(
			[harness.BuildSpec(rowRange: new IndexRangeFilter(1, 2)), harness.BuildSpec("NonExistent")], "fails");
		await harness.IdleAsync();

		var failures = harness.Announced(workflow.Name).Where(e => e.Level == LogLevel.Error).ToList();
		failures.Should().HaveCount(2, "the log of the run sums up what the one of the job tells");
		failures.Should().ContainSingle(e => e.At.All(at => at.Key != "worksheet")).Which.Message.Should().Contain("NonExistent");
		var failure = failures.Single(e => e.At.Any(at => at.Key == "worksheet"));
		failure.At.Should().ContainSingle(at => at.Key == "worksheet")
			.Which.Value.ToString().Should().Be(workflow.Worksheets[1].Plan.Name);
		failure.Message.Should().Contain("NonExistent");
	}

	/// <summary>Each template of a run is summed up once, after the last of its worksheets, whether they failed or not.</summary>
	[Fact(DisplayName = "INTEGRATION: a run with two templates tells when each of them is done")]
	public async Task Log_TwoTemplates_SumsUpEachOnceAfterItsWorksheets()
	{
		await using var harness = new WorkflowTestHarness();
		var rows = new IndexRangeFilter(1, 1);
		var workflow = await harness.StartAsync(
		[
			harness.BuildSpec(rowRange: rows) with { TemplateName = "A" },
			harness.BuildSpec("NonExistent") with { TemplateName = "A" },
			harness.BuildSpec(rowRange: rows) with { TemplateName = "B" }
		], "templates");
		await harness.IdleAsync();

		var contents = harness.Announced(workflow.Name).Select(line => line.Content).ToList();
		contents.OfType<WorkflowStarted>().Should().Equal(new WorkflowStarted(2, 3));
		contents.OfType<WorkflowFinished>().Should().ContainSingle().Which.Groups.Should().Be(2);
		contents.OfType<TemplateDone>().Select(done => (done.Template, done.Worksheets, done.Failed)).Should()
			.BeEquivalentTo([("A", 2, 1), ("B", 1, 0)]);
		var last = contents.FindLastIndex(content =>
			content is WorksheetDone { Template: "A" } or WorksheetFailed { Template: "A" });
		contents.FindIndex(content => content is TemplateDone { Template: "A" }).Should().BeGreaterThan(last);
	}

	/// <summary>With one template the last line of the run already says it.</summary>
	[Fact(DisplayName = "INTEGRATION: a run with one template is summed up once")]
	public async Task Log_OneTemplate_HasNoLineOfItsOwn()
	{
		await using var harness = new WorkflowTestHarness();
		var workflow = await harness.StartAsync([harness.BuildSpec(rowRange: new IndexRangeFilter(1, 1))], "single");
		await harness.IdleAsync();

		var contents = harness.Announced(workflow.Name).Select(line => line.Content).ToList();
		contents.OfType<TemplateDone>().Should().BeEmpty();
		contents.OfType<WorkflowFinished>().Should().ContainSingle();
	}

	/// <summary>Deleting a workflow leaves no log file behind, and nothing writes it again.</summary>
	[Fact(DisplayName = "INTEGRATION: delete does not recreate the log file")]
	public async Task Delete_AfterPause_LeavesNoLogFile()
	{
		await using var harness = new WorkflowTestHarness();
		harness.PauseAfter(1);
		var workflow = await harness.StartAsync([harness.BuildSpec()], "delete");
		await harness.IdleAsync();

		await harness.Runtime.DeleteAsync([workflow.Name]);
		await harness.IdleAsync();

		File.Exists(Path.Combine(harness.LogFolder, $"{Naming.FolderName(workflow.Name)}.log")).Should().BeFalse();
	}
}