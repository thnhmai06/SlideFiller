/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Generation
 * File: Generator.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using Microsoft.Extensions.Logging;
using SlideFiller.Application.Generation.Logic;
using SlideFiller.Application.Generation.Models;
using SlideFiller.Application.Workflows.Services;
using SlideFiller.Domain.Generation.Jobs;
using SlideFiller.Shared;

namespace SlideFiller.Application.Generation.Services;

/// <summary>Starts the run of a request that nothing blocks.</summary>
public interface IGenerator
{
	/// <summary>Checks a request again and starts its run.</summary>
	/// <param name="request">What the user asks for.</param>
	/// <returns>The new run, or <see cref="CheckFailed" /> with what is in the way.</returns>
	Task<Result<string>> RunAsync(GenerationRequest request);
}

/// <inheritdoc cref="IGenerator" />
internal sealed class Generator(
	IChecker checker,
	Runtime runtime,
	GenerationRunFactory factory,
	ILogger<Generator> logger) : IGenerator
{
	private readonly SemaphoreSlim _runLock = new(1, 1);

	/// <inheritdoc />
	public async Task<Result<string>> RunAsync(GenerationRequest request)
	{
		// From the check of the presentation names until the run owns them, no other run may be checked.
		await _runLock.WaitAsync().ConfigureAwait(false);
		try
		{
			var (problems, worksheets) = await checker.CheckAsync(request).ConfigureAwait(false);
			if (problems.Count > 0 || worksheets.Count == 0 || worksheets.Any(job => job.Problems.Count > 0))
				return new CheckFailed(problems, worksheets);

			var outputs = PlanPresentations(request, worksheets);
			var workflow = await runtime.StartAsync(factory.Create(new GenerationInput(request, outputs)))
				.ConfigureAwait(false);
			logger.LogInformation("Run {Run} started with {Count} worksheets.", workflow.Name,
				outputs.Count);
			return workflow.Name;
		}
		finally
		{
			_runLock.Release();
		}
	}

	private static IReadOnlyList<PresentationPlan> PlanPresentations(GenerationRequest request,
		IReadOnlyList<CheckedWorksheet> worksheets)
	{
		var chosen = request.Recipe.Mappings
			.SelectMany(mapping => mapping.Sources.Select(source => (Mapping: mapping, Source: source)))
			.ToList();
		var templates = TemplateNames.Of([.. chosen.Select(item => item.Mapping.Template)]);

		return
		[
			.. chosen.Zip(worksheets, templates).Where(item => item.Second.Rows != 0).Select(item =>
			{
				var ((mapping, source), sheet, template) = item;
				return new PresentationPlan(source, mapping.Template, mapping.Texts, mapping.Images, sheet.Presentation,
					request.AllowLocalPaths)
				{
					TemplateName = template, WorkbookName = sheet.WorkbookName, Name = sheet.Name, FillNotes = mapping.FillNotes,
					Rows = sheet.Rows
				};
			})
		];
	}
}
