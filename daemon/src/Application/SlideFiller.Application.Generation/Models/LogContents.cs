/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Generation
 * File: LogContents.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using SlideFiller.Application.Logging.Models;
using SlideFiller.Domain.Images.Cropping;
using SlideFiller.Shared;

namespace SlideFiller.Application.Generation.Models;

/// <summary>No server answers.</summary>
public sealed record NetworkLost : LogContent
{
	/// <inheritdoc />
	public override string Message => "The network is gone.";
}

/// <summary>The run waits for the network.</summary>
public sealed record NetworkWaiting : LogContent
{
	/// <inheritdoc />
	public override string Message => "Waiting for the network.";
}

/// <summary>The network is back, and the run goes on.</summary>
public sealed record NetworkBack : LogContent
{
	/// <inheritdoc />
	public override string Message => "The network is back.";
}

/// <summary>A workbook was read.</summary>
public sealed record WorkbookOpened : LogContent
{
	/// <inheritdoc />
	public override string Message => "Workbook opened.";
}

/// <summary>A template was read.</summary>
/// <param name="Path">The template.</param>
/// <param name="Slide">The slide that is copied, from 1.</param>
public sealed record TemplateOpened(string Path, int Slide) : LogContent
{
	/// <inheritdoc />
	public override string Message => $"Opened '{Path}', uses slide {Slide}.";
}

/// <summary>All worksheets of a template of the run have ended.</summary>
/// <param name="Template">What the template is called in the run.</param>
/// <param name="Worksheets">How many worksheets it has.</param>
/// <param name="Warnings">How many warnings they have.</param>
/// <param name="Failed">How many of them failed.</param>
public sealed record TemplateDone(string Template, int Worksheets, int Warnings, int Failed) : LogContent
{
	/// <inheritdoc />
	public override string Message =>
		$"Template '{Template}' is done: {Worksheets} worksheets, {Failed} failed, {Warnings} warnings.";
}

/// <summary>The rows of a worksheet were counted.</summary>
/// <param name="Rows">How many there are after the row filter.</param>
public sealed record WorksheetRead(int Rows) : LogContent
{
	/// <inheritdoc />
	public override string Message => $"Read {Rows} rows.";
}

/// <summary>The source has another number of rows than at the last attempt.</summary>
/// <param name="Before">The number of the last attempt.</param>
/// <param name="After">The number now.</param>
public sealed record WorksheetRowsChanged(int Before, int After) : LogContent
{
	/// <inheritdoc />
	public override string Message => $"The rows changed: {Before} rows before, {After} now.";
}

/// <summary>The face detector does not work, so pictures get their next crop.</summary>
/// <param name="ModelUnreadable">Whether the file of the model could not be opened.</param>
public sealed record WorksheetFacesUnavailable(bool ModelUnreadable) : LogContent
{
	/// <inheritdoc />
	public override string Message => ModelUnreadable
		? "Face detection does not work (the model file cannot be opened); pictures get their next crop."
		: "Face detection does not work; pictures get their next crop.";
}

/// <summary>An older file with the name of the result is replaced.</summary>
/// <param name="Path">The file.</param>
public sealed record WorksheetReplaced(string Path) : LogContent
{
	/// <inheritdoc />
	public override string Message => $"Replaces the older '{Path}'.";
}

/// <summary>The file has slides of an earlier attempt.</summary>
/// <param name="Slides">How many it has.</param>
public sealed record WorksheetSlidesFound(int Slides) : LogContent
{
	/// <inheritdoc />
	public override string Message => $"The file has {Slides} slides.";
}

/// <summary>The saved slides are gone.</summary>
public sealed record WorksheetStartedOver : LogContent
{
	/// <inheritdoc />
	public override string Message => "The saved slides are gone.";
}

/// <summary>The worksheet goes on from what it has.</summary>
/// <param name="Slide">The first slide it makes, from 1.</param>
public sealed record WorksheetWentOn(int Slide) : LogContent
{
	/// <inheritdoc />
	public override string Message => $"Goes on from slide {Slide}.";
}

/// <summary>Some of the slides are in the file.</summary>
/// <param name="Slides">How many the file has.</param>
/// <param name="Total">How many it will have.</param>
public sealed record WorksheetSlidesSaved(int Slides, int Total) : LogContent
{
	/// <inheritdoc />
	public override string Message => $"Saved {Slides} of {Total} slides.";
}

/// <summary>The links to other slides are left out of the file.</summary>
public sealed record WorksheetSlideLinksRemoved : LogContent
{
	/// <inheritdoc />
	public override string Message => "The template's links to other slides are left out.";
}

/// <summary>The result is in place.</summary>
/// <param name="Path">The result.</param>
/// <param name="Slides">How many slides it has.</param>
public sealed record WorksheetSaved(string Path, int Slides) : LogContent
{
	/// <inheritdoc />
	public override string Message => $"Saved '{Path}' with {Slides} slides.";
}

/// <summary>There was no row, so no file is made.</summary>
public sealed record WorksheetNothingToCreate : LogContent
{
	/// <inheritdoc />
	public override string Message => "There is no row, so there is nothing to make.";
}

/// <summary>Work on a row begins.</summary>
public sealed record RowStarted : LogContent
{
	/// <inheritdoc />
	public override string Message => "Row started.";
}

/// <summary>A row has its slide.</summary>
/// <param name="Slide">The slide of the row, from 1.</param>
/// <param name="Texts">The placeholders.</param>
/// <param name="Images">The shapes of pictures.</param>
/// <param name="Warnings">How many warnings the row has.</param>
/// <param name="Time">How long it took.</param>
public sealed record RowDone(int Slide, FilledShare Texts, FilledShare Images, int Warnings, TimeSpan Time) : LogContent
{
	/// <inheritdoc />
	public override string Message => $"Row done on slide {Slide}: {Texts.Filled} of {Texts.Total} texts, {Images.Filled} of {Images.Total} images, {Warnings} warnings.";
}

/// <summary>How many of the things to fill have what was set up for them.</summary>
/// <param name="Filled">Those that have it.</param>
/// <param name="Total">All of them.</param>
public readonly record struct FilledShare(int Filled, int Total);
