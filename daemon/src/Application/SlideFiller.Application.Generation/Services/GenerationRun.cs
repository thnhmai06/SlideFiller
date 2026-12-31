/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Generation
 * File: GenerationRun.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using Microsoft.Extensions.Logging;
using SlideFiller.Application.Documents.Ports;
using SlideFiller.Application.Generation.Models;
using SlideFiller.Application.Logging.Ports;
using SlideFiller.Domain.Documents.Presentations;
using SlideFiller.Domain.Documents.Workbooks;
using SlideFiller.Domain.Workflows.Control;
using SlideFiller.Domain.Workflows.Workflows;
using SlideFiller.Domain.Generation.Jobs;
using SlideFiller.Shared;
using Job = SlideFiller.Application.Workflows.Services.Job;
using Workflow = SlideFiller.Application.Workflows.Services.Workflow;

namespace SlideFiller.Application.Generation.Services;

/// <summary>Turns one request into one presentation per worksheet, all generated in parallel.</summary>
public sealed class GenerationRun : Workflow
{
	/// <summary>The persisted discriminator of this run.</summary>
	public const string KindName = "generation";

	private readonly ImageCacheFactory _caches;
	private readonly Lock _lock = new();
	private readonly WorksheetServices _services;
	private readonly string _working;
	private readonly Dictionary<WorkbookIdentifier, SourceGroup<Workbook>> _workbooks;
	private readonly Dictionary<PresentationIdentifier, SourceGroup<ITemplateSample>> _templates;
	private readonly HashSet<(string, string?, int, object)> _told = [];
	private volatile Attempts? _attempts;
	private ImageCache? _images;

	internal GenerationRun(GenerationInput input, WorksheetServices services, ImageCacheFactory caches)
		: base(input.Request.Name, KindName, input)
	{
		Input = input;
		_caches = caches;
		_services = services;
		_working = Path.Combine(services.Workspace.WorkingRoot, Naming.FolderName(Name));
		// The folder forms of two names can be the same, so the later one is numbered: from the input alone, so a
		// restored run finds its folders again.
		var folders = Naming.Unique([.. input.Presentations.Select(output =>
			Path.Combine(Naming.FolderName(output.TemplateName), Naming.FolderName(output.WorkbookName),
				Naming.FolderName(output.Name)))]);
		foreach (var (output, folder) in input.Presentations.Zip(folders))
			Add(new WorksheetJob(output, Path.Combine(_working, folder), services));
		_workbooks = input.Presentations.Select(output => output.Source.Workbook).Distinct().ToDictionary(book => book,
			book => new SourceGroup<Workbook>(() => Reading(plan => plan.Source.Workbook == book),
				ct => services.Workbooks.OpenWorkbookAsync(book, ct), SweepSources));
		_templates = input.Presentations.Select(output => output.Template.Presentation).Distinct().ToDictionary(
			template => template,
			template =>
			{
				int[] slides =
				[
					.. input.Presentations.Where(output => output.Template.Presentation == template)
						.Select(output => output.Template.Slide.Index).Distinct()
				];
				return new SourceGroup<ITemplateSample>(
					() => Reading(plan => plan.Template.Presentation == template),
					ct => services.Presentations.SampleTemplateAsync(template, slides, ct), SweepSources, true);
			});
	}

	/// <summary>What was requested.</summary>
	public new GenerationInput Input { get; }

	/// <summary>The worksheets, one per output, in queue order.</summary>
	public IReadOnlyList<WorksheetJob> Worksheets => [.. Jobs.Cast<WorksheetJob>()];

	/// <inheritdoc />
	public override int Groups => Worksheets.Select(worksheet => worksheet.Plan.TemplateName).Distinct().Count();

	/// <summary>The downloads shared by the worksheets that are at work.</summary>
	internal ImageCache Images
	{
		get
		{
			lock (_lock)
			{
				return _images ??= _caches.Create(Name, Log);
			}
		}
	}

	// The workbook and the template that the worksheets of this run keep open together.
	internal SourceGroup<Workbook> WorkbookSource(WorksheetJob job)
	{
		return _workbooks[job.Plan.Source.Workbook];
	}

	internal SourceGroup<ITemplateSample> TemplateSource(WorksheetJob job)
	{
		return _templates[job.Plan.Template.Presentation];
	}

	// A worksheet that was deleted is not among the jobs any more.
	private IEnumerable<(object, Domain.Workflows.Control.Status)> Reading(Func<PresentationPlan, bool> reads)
	{
		return Jobs.Cast<WorksheetJob>().Where(job => reads(job.Plan)).Select(job => ((object)job, job.Status));
	}

	// Worksheets that were waited for may have been paused, stopped or deleted since their file was last left.
	// Both files are kept for a worksheet again, also one that had already left them.
	internal void Expect(WorksheetJob job)
	{
		WorkbookSource(job).Expect(job);
		TemplateSource(job).Expect(job);
	}

	private void SweepSources()
	{
		foreach (var group in _workbooks.Values) group.Sweep();
		foreach (var group in _templates.Values) group.Sweep();
	}

	/// <inheritdoc />
	public override ValueTask OnIdleAsync(bool over)
	{
		foreach (var group in _workbooks.Values) group.Release();
		foreach (var group in _templates.Values) group.Release();
		lock (_lock)
		{
			_images?.Dispose();
			_images = null;
		}

		if (!over) return default;

		_caches.DeleteFolder(Name, Log);
		if (Jobs.Any(job => ((WorksheetJob)job).IsCutOff)) return default;

		try
		{
			if (_services.Files.DirectoryExists(_working)) _services.Files.DeleteDirectory(_working, true);
		}
		catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
		{
			Log.Write(LogLevel.Warning, $"Failed to remove working folder '{_working}'.", ex);
		}

		return default;
	}

	/// <inheritdoc />
	public override ILog LogOf(Job job)
	{
		return WorkbookLog((WorksheetJob)job).At("worksheet", ((WorksheetJob)job).Plan.Name, job.Attempt);
	}

	/// <inheritdoc />
	public override void LogFailure(Job job, Problem problem, Exception? error)
	{
		var worksheet = (WorksheetJob)job;
		// What several worksheets share is told of once, on its own level.
		switch (problem)
		{
			case TemplateProblem:
				if (UntoldOfTemplate(worksheet, problem)) TemplateLog(worksheet).Write(LogLevel.Error, problem, error);
				break;
			case WorkbookProblem:
				if (UntoldOfWorkbook(worksheet, problem)) WorkbookLog(worksheet).Write(LogLevel.Error, problem, error);
				break;
			default:
				base.LogFailure(job, problem, error);
				break;
		}
	}

	/// <inheritdoc />
	public override void LogEnded(Job job)
	{
		if (OfTemplate((WorksheetJob)job).Any(worksheet => !worksheet.Status.IsOver)) return;

		var template = ((WorksheetJob)job).Plan.TemplateName;
		WorksheetJob[] worksheets = [.. OfTemplate((WorksheetJob)job)];
		TemplateLog((WorksheetJob)job).Write(LogLevel.Information,
			new TemplateDone(template, worksheets.Length, worksheets.Sum(worksheet => worksheet.Warnings),
				worksheets.Count(worksheet => worksheet.Status == Domain.Workflows.Control.Status.Failed)));
	}

	// Tells that the template of a worksheet was read, once for each attempt at it.
	internal void TellTemplateOpened(WorksheetJob job)
	{
		var opened = new TemplateOpened(job.Plan.Template.Presentation.Path, job.Plan.Template.Slide.Index);
		if (UntoldOfTemplate(job, opened)) TemplateLog(job).Write(LogLevel.Information, opened);
	}

	// Tells that the workbook of a worksheet was read, once for each attempt at it.
	internal void TellWorkbookOpened(WorksheetJob job)
	{
		var opened = new WorkbookOpened();
		if (UntoldOfWorkbook(job, opened)) WorkbookLog(job).Write(LogLevel.Information, opened);
	}

	private bool UntoldOfTemplate(WorksheetJob job, object what)
	{
		return Untold(job.Plan.TemplateName, null, AttemptAt(job, null), what);
	}

	private bool UntoldOfWorkbook(WorksheetJob job, object what)
	{
		return Untold(job.Plan.TemplateName, job.Plan.WorkbookName, AttemptAt(job, job.Plan.WorkbookName), what);
	}

	private bool Untold(string template, string? workbook, int attempt, object what)
	{
		lock (_lock)
		{
			return _told.Add((template, workbook, attempt, what));
		}
	}

	private ILog TemplateLog(WorksheetJob job)
	{
		return Log.At("template", job.Plan.TemplateName, AttemptAt(job, null));
	}

	private ILog WorkbookLog(WorksheetJob job)
	{
		return Log.At("template", job.Plan.TemplateName)
			.At("workbook", job.Plan.WorkbookName, AttemptAt(job, job.Plan.WorkbookName));
	}

	private IEnumerable<WorksheetJob> OfTemplate(WorksheetJob job)
	{
		return Jobs.Cast<WorksheetJob>().Where(other => other.Plan.TemplateName == job.Plan.TemplateName);
	}

	// The attempt at a template or a workbook is the highest one of its worksheets.
	// Every line of the log asks for it, so it is worked out for all of them at once and kept until an attempt changes.
	private int AttemptAt(WorksheetJob job, string? workbook)
	{
		var version = Version;
		if (_attempts is not { } known || known.Version != version)
		{
			var highest = new Dictionary<(string, string?), int>();
			foreach (var other in Jobs.Cast<WorksheetJob>())
			foreach (var name in (string?[])[null, other.Plan.WorkbookName])
			{
				var key = (other.Plan.TemplateName, name);
				highest[key] = Math.Max(highest.GetValueOrDefault(key), other.Attempt);
			}

			_attempts = known = new Attempts(version, highest);
		}

		// A worksheet that was deleted is not among the jobs any more.
		return Math.Max(job.Attempt, known.Highest.GetValueOrDefault((job.Plan.TemplateName, workbook)));
	}

	private sealed record Attempts(int Version, Dictionary<(string, string?), int> Highest);
}
