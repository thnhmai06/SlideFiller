/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Documents
 * File: IPresentationService.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using SlideFiller.Domain.Documents.Presentations;
using SlideFiller.Shared;

namespace SlideFiller.Application.Documents.Ports;

/// <summary>
///     Defines the contract for opening and summarizing PowerPoint presentations.
/// </summary>
public interface IPresentationService
{
	/// <summary>
	///     Opens a presentation in <b>read-write</b> mode asynchronously.
	/// </summary>
	/// <param name="identifier">The presentation to open.</param>
	/// <param name="ct">Token to cancel the opening.</param>
	/// <returns>The presentation, or a <see cref="TemplateProblem" /> when the file cannot be used.</returns>
	/// <exception cref="OperationCanceledException">If <paramref name="ct" /> is canceled.</exception>
	Task<Result<Presentation>> OpenPresentationAsync(PresentationIdentifier identifier,
		CancellationToken ct = default);

	/// <summary>
	///     Opens a presentation in <b>read</b> mode asynchronously.
	/// </summary>
	/// <param name="identifier">The presentation to open.</param>
	/// <param name="ct">Token to cancel the opening.</param>
	/// <returns>The presentation, or a <see cref="TemplateProblem" /> when the file cannot be used.</returns>
	/// <exception cref="OperationCanceledException">If <paramref name="ct" /> is canceled.</exception>
	Task<Result<ReadOnlyPresentation>> OpenPresentationReadOnlyAsync(PresentationIdentifier identifier,
		CancellationToken ct = default);

	/// <summary>
	///     Takes from a template what making slides out of it needs, and lets the file go. Later changes of the file do not
	///     change the sample.
	/// </summary>
	/// <param name="identifier">The template.</param>
	/// <param name="slides">The 1-based slides that will be copied; numbers the template does not have are ignored.</param>
	/// <param name="ct">Cancels the reading.</param>
	Task<Result<ITemplateSample>> SampleTemplateAsync(PresentationIdentifier identifier,
		IReadOnlyCollection<int> slides, CancellationToken ct = default);

	/// <summary>
	///     Describes a presentation, opening it only for the time it takes and closing it before returning.
	/// </summary>
	/// <param name="identifier">The presentation to describe.</param>
	/// <param name="ct">Token to cancel the opening.</param>
	/// <exception cref="OperationCanceledException">If <paramref name="ct" /> is canceled.</exception>
	Task<Result<PresentationSummary>> SummarizePresentationAsync(PresentationIdentifier identifier,
		CancellationToken ct = default);
}

/// <summary>
///     The template slides a run copies, with the presentation they go into. It never changes, so all may read it at once.
/// </summary>
public interface ITemplateSample : IDisposable
{
	/// <summary>Differs when the file the sample was taken of differs.</summary>
	string Version { get; }

	/// <summary>The number of slides of the template.</summary>
	int SlideCount { get; }

	/// <summary>
	///     Gets a reading of a sampled slide for one reader. It shows the shapes that have something to fill, and tells and
	///     copies everything else as the template slide does.
	/// </summary>
	/// <param name="slide">One of the slides the sample was taken of.</param>
	SlideReading OpenSlide(int slide);

	/// <summary>Creates the presentation without slides that the copies go into, without write protection.</summary>
	Presentation CreatePresentation();
}

/// <summary>A slide of a sample; disposing it ends the reading.</summary>
/// <param name="Slide">The slide.</param>
/// <param name="Source">What holds the slide.</param>
public sealed record SlideReading(ReadOnlySlide Slide, IDisposable Source) : IDisposable
{
	/// <inheritdoc />
	public void Dispose()
	{
		Source.Dispose();
	}
}
