/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Workflows.Tests
 * File: SourceGroupIntegrationTests.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using FluentAssertions;
using Microsoft.Extensions.DependencyInjection;
using SlideFiller.Application.Documents.Ports;
using SlideFiller.Domain.Documents.Presentations;
using SlideFiller.Domain.Documents.Workbooks;
using SlideFiller.Domain.Workflows.Control;
using SlideFiller.Shared;
using Xunit;

namespace SlideFiller.Infrastructure.Workflows.Tests.Integration;

/// <summary>Tests that the worksheets of a run keep the files they share open together.</summary>
public sealed class SourceGroupIntegrationTests
{
	private readonly Tally _workbooks = new();
	private readonly Tally _templates = new();

	private WorkflowTestHarness CreateHarness()
	{
		var harness = new WorkflowTestHarness(services =>
		{
			Decorate<IWorkbookService>(services, real => new CountingWorkbooks(real, _workbooks));
			Decorate<IPresentationService>(services, real => new CountingPresentations(real, _templates));
		});
		harness.Settings.MaxConcurrentWorksheets = 1;
		return harness;
	}

	private static void Decorate<T>(IServiceCollection services, Func<T, T> wrap) where T : class
	{
		var real = services.Last(service => service.ServiceType == typeof(T)).ImplementationType!;
		services.AddSingleton<T>(provider => wrap((T)ActivatorUtilities.CreateInstance(provider, real)));
	}

	/// <summary>One file stays open from the first worksheet to the last, and nothing is left open afterwards.</summary>
	[Fact]
	public async Task Run_WorksheetsInTurn_KeepTheSharedFilesOpen()
	{
		await using var harness = CreateHarness();

		var run = await harness.StartAsync([harness.BuildSpec(), harness.BuildSpec(), harness.BuildSpec()]);
		await harness.IdleAsync();

		run.Status.Should().Be(Status.Complete);
		_workbooks.Should().BeEquivalentTo(new { Open = 0, TimesEmptied = 1 });
		_templates.Should().BeEquivalentTo(new { Open = 0, TimesEmptied = 1 });
	}

	/// <summary>A paused run holds no file.</summary>
	[Fact]
	public async Task Run_Paused_HoldsNoFile()
	{
		await using var harness = CreateHarness();
		harness.PauseAfter(1);

		var run = await harness.StartAsync([harness.BuildSpec(), harness.BuildSpec()]);
		await harness.IdleAsync();

		run.Status.Should().Be(Status.Paused);
		_workbooks.Open.Should().Be(0);
		_templates.Open.Should().Be(0);
	}

	private sealed class Tally
	{
		private readonly Lock _lock = new();

		public int Open { get; private set; }

		public int TimesEmptied { get; private set; }

		public void Opened()
		{
			lock (_lock)
			{
				Open++;
			}
		}

		public void Closed()
		{
			lock (_lock)
			{
				if (--Open == 0) TimesEmptied++;
			}
		}
	}

	private sealed class CountingWorkbooks(IWorkbookService real, Tally tally) : IWorkbookService
	{
		public async Task<Result<Workbook>> OpenWorkbookAsync(WorkbookIdentifier identifier,
			CancellationToken ct = default)
		{
			var book = (await real.OpenWorkbookAsync(identifier, ct)).Require();
			tally.Opened();
			return new CountedWorkbook(book, tally);
		}

		public Task<Result<WorkbookSummary>> SummarizeWorkbookAsync(WorkbookIdentifier identifier,
			CancellationToken ct = default)
		{
			return real.SummarizeWorkbookAsync(identifier, ct);
		}

		public Task<Result<RowPreview>> PreviewRowsAsync(WorkbookIdentifier identifier, string worksheet,
			RowFilter filter, CancellationToken ct = default)
		{
			return real.PreviewRowsAsync(identifier, worksheet, filter, ct);
		}
	}

	private sealed class CountedWorkbook(Workbook real, Tally tally) : Workbook
	{
		public override WorkbookIdentifier Identifier => real.Identifier;

		public override IEnumerable<Worksheet> Worksheets => real.Worksheets;

		public override Worksheet? GetWorksheet(WorksheetIdentifier worksheet)
		{
			return real.GetWorksheet(worksheet);
		}

		public override void Dispose()
		{
			real.Dispose();
			tally.Closed();
		}
	}

	private sealed class CountingPresentations(IPresentationService real, Tally tally) : IPresentationService
	{
		public Task<Result<Presentation>> OpenPresentationAsync(PresentationIdentifier identifier,
			CancellationToken ct = default)
		{
			return real.OpenPresentationAsync(identifier, ct);
		}

		public Task<Result<ReadOnlyPresentation>> OpenPresentationReadOnlyAsync(PresentationIdentifier identifier,
			CancellationToken ct = default)
		{
			return real.OpenPresentationReadOnlyAsync(identifier, ct);
		}

		public async Task<Result<ITemplateSample>> SampleTemplateAsync(PresentationIdentifier identifier,
			IReadOnlyCollection<int> slides, CancellationToken ct = default)
		{
			var sample = (await real.SampleTemplateAsync(identifier, slides, ct)).Require();
			tally.Opened();
			return new CountedSample(sample, tally);
		}

		public Task<Result<PresentationSummary>> SummarizePresentationAsync(PresentationIdentifier identifier,
			CancellationToken ct = default)
		{
			return real.SummarizePresentationAsync(identifier, ct);
		}
	}

	private sealed class CountedSample(ITemplateSample real, Tally tally) : ITemplateSample
	{
		public string Version => real.Version;

		public int SlideCount => real.SlideCount;

		public SlideReading OpenSlide(int slide)
		{
			return real.OpenSlide(slide);
		}

		public Presentation CreatePresentation()
		{
			return real.CreatePresentation();
		}

		public void Dispose()
		{
			real.Dispose();
			tally.Closed();
		}
	}
}
