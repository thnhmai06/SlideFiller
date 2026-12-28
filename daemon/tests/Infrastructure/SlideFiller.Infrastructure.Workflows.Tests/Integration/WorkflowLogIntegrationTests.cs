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
using SlideFiller.Application.Logging.Models;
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

		var failure = harness.Announced(workflow.Name).Should().ContainSingle(e => e.Level == LogLevel.Error).Which;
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

		var lines = harness.Announced(workflow.Name);
		var contents = lines.Select(line => line.Content).ToList();
		contents.OfType<WorkflowStarted>().Should().Equal(new WorkflowStarted(2, 3));
		contents.OfType<WorkflowFinished>().Should().ContainSingle().Which.Groups.Should().Be(2);
		contents.OfType<TemplateDone>().Select(done => (done.Template, done.Worksheets, done.Failed)).Should()
			.BeEquivalentTo([("A", 2, 1), ("B", 1, 0)]);
		foreach (var template in new[] { "A", "B" })
		{
			var own = lines.Where(line => line.At.Any(at => at.Key == "template" && Equals(at.Value, template))).ToList();
			own[^1].Content.Should().BeOfType<TemplateDone>("nothing of a template comes after its end");
			own.Where(line => line.At[^1].Key == "template").Select(line => line.Content!.GetType()).Should()
				.Equal(typeof(TemplateOpened), typeof(TemplateDone));
		}
	}

	/// <summary>A template that cannot be read is told of once, on its own level, however many worksheets fail with it.</summary>
	[Fact(DisplayName = "INTEGRATION: a template problem is one line of the template, and one more after a retry")]
	public async Task Log_TemplateIsGone_TellsItOnceForEachAttempt()
	{
		await using var harness = new WorkflowTestHarness();
		var spec = harness.BuildSpec();
		var gone = spec with
		{
			Template = spec.Template with { Presentation = spec.Template.Presentation with { Path = Path.Combine(harness.TempRoot, "Gone.pptx") } }
		};
		var workflow = await harness.StartAsync(
			[gone, gone with { Name = "Other", PresentationPath = gone.PresentationPath + "2.pptx" }], "gone");
		await harness.IdleAsync();

		Errors().Should().ContainSingle().Which.At[^1].Key.Should().Be("template");

		harness.Runtime.Resume([workflow.Name]);
		await harness.IdleAsync();

		Errors().Select(line => line.Attempt).Should().Equal(1, 2);
		return;

		List<LogLine> Errors()
		{
			return [.. harness.Announced(workflow.Name).Where(line => line.Level == LogLevel.Error)];
		}
	}

	/// <summary>With one template the log of the run holds only what the run does.</summary>
	[Fact(DisplayName = "INTEGRATION: the log of a run has no line of a template")]
	public async Task Log_OneTemplate_IsSummedUpOnItsOwnLevel()
	{
		await using var harness = new WorkflowTestHarness();
		var workflow = await harness.StartAsync([harness.BuildSpec(rowRange: new IndexRangeFilter(1, 1))], "single");
		await harness.IdleAsync();

		var lines = harness.Announced(workflow.Name);
		lines.Where(line => line.At[^1].Key == "run").Select(line => line.Content!.GetType()).Should()
			.Equal(typeof(WorkflowStarted), typeof(WorkflowFinished));
		lines.Should().ContainSingle(line => line.Content is TemplateDone);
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