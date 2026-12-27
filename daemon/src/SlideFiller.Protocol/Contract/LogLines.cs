/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Protocol
 * File: LogLines.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

namespace SlideFiller.Protocol.Contract;

#region Content

/// <summary>Content without data.</summary>
public sealed record PlainContent(string Type) : LogContent(Type);

/// <summary>A run started.</summary>
public sealed record RunStartedContent(string Type, int Templates, int Worksheets) : LogContent(Type);

/// <summary>A run is over.</summary>
/// <param name="Seconds">How long it was at work, without the time it was paused.</param>
public sealed record SummaryContent(string Type, int Templates, int Worksheets, int Warnings, int Failed, double Seconds)
	: LogContent(Type);

/// <summary>A worksheet of the run is done.</summary>
public sealed record WorksheetDoneContent(string Type, string Template, string Workbook, string Worksheet, int Slides, int Warnings)
	: LogContent(Type);

/// <summary>A worksheet of the run failed.</summary>
public sealed record WorksheetFailedContent(string Type, string Template, string Workbook, string Worksheet, Problem Cause)
	: LogContent(Type);

/// <summary>All worksheets of a template of the run have ended.</summary>
public sealed record TemplateDoneContent(string Type, string Template, int Worksheets, int Warnings, int Failed)
	: LogContent(Type);

/// <summary>The rows of a worksheet were read.</summary>
public sealed record RowsContent(string Type, int Rows) : LogContent(Type);

/// <summary>The number of rows differs from the last attempt.</summary>
public sealed record ChangeContent(string Type, int Before, int After) : LogContent(Type);

/// <summary>The slide of the template that every slide is a copy of.</summary>
public sealed record TemplateContent(string Type, string Path, int Slide) : LogContent(Type);

/// <summary>Something about a column.</summary>
public sealed record ColumnContent(string Type, string Column) : LogContent(Type);

/// <summary>Something about a file.</summary>
public sealed record PathContent(string Type, string Path) : LogContent(Type);

/// <summary>A number of slides.</summary>
public sealed record SlidesContent(string Type, int Slides) : LogContent(Type);

/// <summary>Something about a slide.</summary>
public sealed record SlideContent(string Type, int Slide) : LogContent(Type);

/// <summary>Some slides are in the file.</summary>
public sealed record SavedSlidesContent(string Type, int Slides, int Of) : LogContent(Type);

/// <summary>A result is in place.</summary>
public sealed record SavedContent(string Type, string Path, int Slides) : LogContent(Type);

/// <summary>How many of the texts or pictures of a row have what was set up for them.</summary>
public sealed record Share(int Filled, int Of);

/// <summary>A row has its slide.</summary>
public sealed record RowDoneContent(
	string Type, int Slide, Share Texts, Share Images, int Warnings, double Seconds) : LogContent(Type);

#endregion

#region Items

/// <summary>What the user set up to be filled.</summary>
/// <param name="Kind"><c>Text</c> for a placeholder, <c>Image</c> for the shape of a picture.</param>
/// <param name="Name">The name of the placeholder or the shape.</param>
public sealed record Item(ItemKind Kind, string Name);

/// <summary>What kind of thing is filled.</summary>
public enum ItemKind
{
	/// <summary>A placeholder.</summary>
	Text,

	/// <summary>The shape of a picture.</summary>
	Image
}

/// <summary>What an item without a value has instead.</summary>
public enum ItemResult
{
	/// <summary>Nothing.</summary>
	Empty,

	/// <summary>The picture of the template.</summary>
	TemplatePicture,

	/// <summary>The alternative picture.</summary>
	AlternativePicture
}

/// <summary>Something about an item.</summary>
public sealed record ItemContent(string Type, Item Item) : LogContent(Type);

/// <summary>Something about an item and one of its columns.</summary>
public sealed record ItemColumnContent(string Type, Item Item, string Column) : LogContent(Type);

/// <summary>A column has an error of Excel, such as <c>#N/A</c>, in the row.</summary>
public sealed record ItemErrorContent(string Type, Item Item, string Column, string Error) : LogContent(Type);

/// <summary>A source gave no picture. The column in the cause is <c>null</c> for the alternative picture.</summary>
public sealed record ItemCauseContent(string Type, Item Item, Problem Cause) : LogContent(Type);

/// <summary>A server refused.</summary>
/// <param name="Status">The HTTP status; <c>null</c> without an answer.</param>
public sealed record ItemStatusContent(string Type, Item Item, int? Status) : LogContent(Type);

/// <summary>A download is tried again.</summary>
/// <param name="Attempt">Which of the new tries it is, from 1.</param>
/// <param name="Of">How many there are at most.</param>
/// <param name="Seconds">The wait before it.</param>
public sealed record ItemRetryContent(string Type, Item Item, int Attempt, int Of, double Seconds) : LogContent(Type);

/// <summary>A picture was downloaded.</summary>
public sealed record ItemDownloadContent(string Type, Item Item, long Bytes, double Seconds) : LogContent(Type);

/// <summary>Something about an item and a crop.</summary>
public sealed record ItemCropContent(string Type, Item Item, Crop Crop) : LogContent(Type);

/// <summary>No column gave what the item needs.</summary>
/// <param name="Columns">The columns that were tried, in order.</param>
/// <param name="Result">What is there instead.</param>
public sealed record ItemMissingContent(string Type, Item Item, IReadOnlyList<string> Columns, ItemResult Result)
	: LogContent(Type);

#endregion

#region Lines

/// <summary>How much a log line matters.</summary>
public enum LineLevel
{
	/// <summary>The finest detail.</summary>
	Trace,

	/// <summary>Technical detail.</summary>
	Debug,

	/// <summary>What a user reads.</summary>
	Information,

	/// <summary>Something to look at.</summary>
	Warning,

	/// <summary>Something failed.</summary>
	Error,

	/// <summary>Nothing can go on.</summary>
	Critical
}

/// <summary>A line of the log of a run.</summary>
/// <param name="Content">What the line says as data; <c>null</c> for a technical line.</param>
public sealed record LogLine(
	int Number,
	DateTimeOffset Timestamp,
	LineLevel Level,
	At At,
	int Attempt,
	LogContent? Content,
	string Message,
	string? Error);

/// <summary>A line of the log of the daemon.</summary>
public sealed record SystemLine(int Number, DateTimeOffset Timestamp, LineLevel Level, string Message, string? Error);

#endregion
