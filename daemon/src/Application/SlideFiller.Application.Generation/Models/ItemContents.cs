/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Generation
 * File: ItemContents.cs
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

/// <summary>What the user set up to be filled.</summary>
/// <param name="Kind">What kind of thing it is.</param>
/// <param name="Name">The name of the placeholder or the shape.</param>
public readonly record struct LogItem(LogItemKind Kind, string Name)
{
	/// <inheritdoc />
	public override string ToString()
	{
		return $"{Kind} \"{Name}\"";
	}
}

/// <summary>What kind of thing is filled.</summary>
public enum LogItemKind
{
	/// <summary>A placeholder.</summary>
	Text,

	/// <summary>The shape of a picture.</summary>
	Image
}

/// <summary>What an item without a value has instead.</summary>
public enum LogItemResult
{
	/// <summary>Nothing.</summary>
	Empty,

	/// <summary>The picture of the template.</summary>
	TemplatePicture,

	/// <summary>The alternative picture.</summary>
	AlternativePicture
}

/// <summary>
///     One thing that happened to an item of a row. A line tells one step and never the next one, and names the column,
///     never what is in its cell.
/// </summary>
/// <param name="Item">The item.</param>
public abstract record ItemContent(LogItem Item) : LogContent
{
	/// <inheritdoc />
	public sealed override string Message => $"{Item}: {What}.";

	/// <summary>What happened, in English.</summary>
	protected abstract string What { get; }
}

/// <summary>A column is blank in the row.</summary>
/// <param name="Item">The item.</param>
/// <param name="Column">The name of the column.</param>
public sealed record ItemColumnBlank(LogItem Item, string Column) : ItemContent(Item)
{
	/// <inheritdoc />
	protected override string What => $"column \"{Column}\" is blank";
}

/// <summary>A column has an error of the spreadsheet in the row.</summary>
/// <param name="Item">The item.</param>
/// <param name="Column">The name of the column.</param>
/// <param name="Error">The error, such as <c>#N/A</c>.</param>
public sealed record ItemColumnError(LogItem Item, string Column, string Error) : ItemContent(Item)
{
	/// <inheritdoc />
	protected override string What => $"column \"{Column}\" has the error {Error}";
}

/// <summary>A source gave no picture.</summary>
/// <param name="Item">The item.</param>
/// <param name="Cause">Why, with the column it is about.</param>
public sealed record ItemColumnFailed(LogItem Item, Problem Cause) : ItemContent(Item)
{
	/// <inheritdoc />
	protected override string What => $"no picture: {Cause.Message.TrimEnd('.')}";
}

/// <summary>The next column is tried.</summary>
/// <param name="Item">The item.</param>
/// <param name="Column">The name of the column.</param>
public sealed record ItemNextColumn(LogItem Item, string Column) : ItemContent(Item)
{
	/// <inheritdoc />
	protected override string What => $"goes on with column \"{Column}\"";
}

/// <summary>The picture of a column is asked for.</summary>
/// <param name="Item">The item.</param>
/// <param name="Column">The name of the column.</param>
public sealed record ItemDownloading(LogItem Item, string Column) : ItemContent(Item)
{
	/// <inheritdoc />
	protected override string What => $"downloading from column \"{Column}\"";
}

/// <summary>A try to download failed.</summary>
/// <param name="Item">The item.</param>
/// <param name="Status">The HTTP status, when the server answered.</param>
public sealed record ItemTryFailed(LogItem Item, int? Status) : ItemContent(Item)
{
	/// <inheritdoc />
	protected override string What => Status is { } status ? $"the server refused (HTTP {status})" : "the server does not answer";
}

/// <summary>The download is tried again.</summary>
/// <param name="Item">The item.</param>
/// <param name="Attempt">Which of the new tries it is, from 1.</param>
/// <param name="Total">How many there are at most.</param>
/// <param name="Delay">The wait before it.</param>
public sealed record ItemRetrying(LogItem Item, int Attempt, int Total, TimeSpan Delay) : ItemContent(Item)
{
	/// <inheritdoc />
	protected override string What => FormattableString.Invariant($"tries again in {Delay.TotalSeconds:0.#} seconds ({Attempt} of {Total})");
}

/// <summary>The download waits for the network.</summary>
/// <param name="Item">The item.</param>
public sealed record ItemNetworkLost(LogItem Item) : ItemContent(Item)
{
	/// <inheritdoc />
	protected override string What => "waiting for the network";
}

/// <summary>The download goes on because the network is back.</summary>
/// <param name="Item">The item.</param>
public sealed record ItemNetworkBack(LogItem Item) : ItemContent(Item)
{
	/// <inheritdoc />
	protected override string What => "the network is back";
}

/// <summary>The picture was downloaded.</summary>
/// <param name="Item">The item.</param>
/// <param name="Bytes">The size of the file.</param>
/// <param name="Time">How long the download took.</param>
public sealed record ItemDownloaded(LogItem Item, long Bytes, TimeSpan Time) : ItemContent(Item)
{
	/// <inheritdoc />
	protected override string What => FormattableString.Invariant($"downloaded ({Bytes} bytes, {Time.TotalSeconds:0.#} seconds)");
}

/// <summary>The picture was downloaded before.</summary>
/// <param name="Item">The item.</param>
public sealed record ItemReused(LogItem Item) : ItemContent(Item)
{
	/// <inheritdoc />
	protected override string What => "uses the picture that was downloaded before";
}

/// <summary>The picture was downloaded before its row came for it.</summary>
/// <param name="Item">The item.</param>
/// <param name="Column">The name of the column.</param>
/// <param name="Bytes">The size of the file.</param>
/// <param name="Time">How long the download took.</param>
public sealed record ItemDownloadedAhead(LogItem Item, string Column, long Bytes, TimeSpan Time) : ItemContent(Item)
{
	/// <inheritdoc />
	protected override string What => FormattableString.Invariant(
		$"downloaded ahead from column \"{Column}\" ({Bytes} bytes, {Time.TotalSeconds:0.#} seconds)");
}

/// <summary>The link failed while it was downloaded ahead.</summary>
/// <param name="Item">The item.</param>
/// <param name="Column">The name of the column.</param>
/// <param name="Status">The HTTP status, when the server answered.</param>
public sealed record ItemAheadFailed(LogItem Item, string Column, int? Status) : ItemContent(Item)
{
	/// <inheritdoc />
	protected override string What =>
		$"could not download from column \"{Column}\" ({(Status is { } status ? $"HTTP {status}" : "no answer")}, tried ahead)";
}

/// <summary>The worksheet lacks a column of the item, which other columns stand in for.</summary>
/// <param name="Item">The item.</param>
/// <param name="Columns">The columns that are used, in order of priority.</param>
/// <param name="Missing">The columns the worksheet does not have.</param>
public sealed record ItemStandIn(LogItem Item, IReadOnlyList<string> Columns, IReadOnlyList<string> Missing)
	: ItemContent(Item)
{
	/// <inheritdoc />
	protected override string What =>
		$"uses column {Quoted(Columns)} (the worksheet does not have column {Quoted(Missing)})";

	private static string Quoted(IEnumerable<string> names) => string.Join(", ", names.Select(name => $"\"{name}\""));
}

/// <summary>A crop found nothing to go by, such as a face.</summary>
/// <param name="Item">The item.</param>
/// <param name="Crop">The crop.</param>
public sealed record ItemCropSkipped(LogItem Item, RoiOption Crop) : ItemContent(Item)
{
	/// <inheritdoc />
	protected override string What => "the crop found nothing to go by";
}

/// <summary>A crop succeeded.</summary>
/// <param name="Item">The item.</param>
/// <param name="Crop">The crop that was used.</param>
public sealed record ItemCropped(LogItem Item, RoiOption Crop) : ItemContent(Item)
{
	/// <inheritdoc />
	protected override string What => "cropped";
}

/// <summary>The app failed while it cropped.</summary>
/// <param name="Item">The item.</param>
/// <param name="Crop">The crop.</param>
/// <param name="FaceDetection">Whether the face detector is what failed.</param>
public sealed record ItemCropFailed(LogItem Item, RoiOption Crop, bool FaceDetection) : ItemContent(Item)
{
	/// <inheritdoc />
	protected override string What => FaceDetection ? "the crop failed (face detection failed)" : "the crop failed";
}

/// <summary>The next crop is tried.</summary>
/// <param name="Item">The item.</param>
/// <param name="Crop">The crop.</param>
public sealed record ItemNextCrop(LogItem Item, RoiOption Crop) : ItemContent(Item)
{
	/// <inheritdoc />
	protected override string What => "goes on with the next crop";
}

/// <summary>An item has what was set up for it.</summary>
/// <param name="Item">The item.</param>
/// <param name="Column">The name of the column.</param>
public sealed record ItemFilled(LogItem Item, string Column) : ItemContent(Item)
{
	/// <inheritdoc />
	protected override string What => $"filled from column \"{Column}\"";
}

/// <summary>A placeholder that the template writes only in conditional blocks has no text.</summary>
/// <param name="Item">The item.</param>
public sealed record ItemConditional(LogItem Item) : ItemContent(Item)
{
	/// <inheritdoc />
	protected override string What => "left to the conditional block of the template";
}

/// <summary>No column gave what the item needs.</summary>
/// <param name="Item">The item.</param>
/// <param name="Columns">The columns that were tried, in order.</param>
/// <param name="Result">What is there instead.</param>
public sealed record ItemMissing(LogItem Item, IReadOnlyList<string> Columns, LogItemResult Result) : ItemContent(Item)
{
	/// <inheritdoc />
	protected override string What => $"{Result switch
	{
		LogItemResult.Empty => "left empty",
		LogItemResult.TemplatePicture => "keeps the picture of the template",
		_ => "has the alternative picture"
	}}{(Columns.Count == 0 ? "" : $" (no column has one: {string.Join(", ", Columns.Select(column => $"\"{column}\""))})")}";
}

/// <summary>A placeholder of the template has no column, so it stays as written on every slide.</summary>
/// <param name="Item">The item.</param>
public sealed record ItemUnbound(LogItem Item) : ItemContent(Item)
{
	/// <inheritdoc />
	protected override string What => "stays as written on every slide (it has no column)";
}
