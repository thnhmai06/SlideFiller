/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Hosts.Server
 * File: WireModels.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using SlideFiller.Application.Generation.Models;
using SlideFiller.Application.Workflows.Models;
using SlideFiller.Domain.Images.Cropping;
using SlideFiller.Domain.Settings;
using SlideFiller.Protocol.Contract;
using LogLine = SlideFiller.Application.Logging.Models.LogLine;
using Settings = SlideFiller.Protocol.Contract.Settings;
using SystemLine = SlideFiller.Application.Logging.Models.SystemLine;
using UpdateState = SlideFiller.Protocol.Contract.UpdateState;

namespace SlideFiller.Hosts.Server;

/// <summary>Gives the data of the daemon its form on the wire.</summary>
internal static class WireModels
{
	/// <summary>The content of each type of log content that is not a problem.</summary>
	private static readonly Dictionary<Type, Func<object, Protocol.Contract.LogContent>> Contents = [];

	static WireModels()
	{
		Add<WorkflowStarted>(c => new RunStartedContent("Run.Started", c.Groups, c.Jobs));
		Add<WorkflowPaused>(_ => new PlainContent("Run.Paused"));
		Add<WorkflowResumed>(_ => new PlainContent("Run.Resumed"));
		Add<WorkflowStopped>(_ => new PlainContent("Run.Stopped"));
		Add<WorkflowFinished>(c =>
			new SummaryContent("Run.Finished", c.Groups, c.Jobs, c.Warnings, c.Failed, Seconds(c.Time)));
		Add<NetworkLost>(_ => new PlainContent("Run.NetworkLost"));
		Add<NetworkWaiting>(_ => new PlainContent("Run.NetworkWaiting"));
		Add<NetworkBack>(_ => new PlainContent("Run.NetworkBack"));
		Add<TemplateOpened>(c => new TemplateContent("Template.Opened", c.Path, c.Slide));
		Add<TemplateDone>(c =>
			new TemplateDoneContent("Template.Done", c.Template, c.Worksheets, c.Warnings, c.Failed));
		Add<JobWaiting>(_ => new PlainContent("Worksheet.Waiting"));
		Add<JobStarted>(_ => new PlainContent("Worksheet.Started"));
		Add<JobResumed>(_ => new PlainContent("Worksheet.Resumed"));
		Add<JobPaused>(_ => new PlainContent("Worksheet.Paused"));
		Add<JobStopped>(_ => new PlainContent("Worksheet.Stopped"));
		Add<WorkbookOpened>(_ => new PlainContent("Workbook.Opened"));
		Add<WorksheetRead>(c => new RowsContent("Worksheet.Read", c.Rows));
		Add<WorksheetRowsChanged>(c => new ChangeContent("Worksheet.RowsChanged", c.Before, c.After));
		Add<WorksheetFacesUnavailable>(c => new PlainContent(c.ModelUnreadable
			? "Worksheet.FaceModelUnreadable"
			: "Worksheet.FaceDetectionFailed"));
		Add<WorksheetReplaced>(c => new PathContent("Worksheet.Replaced", c.Path));
		Add<WorksheetSlidesFound>(c => new SlidesContent("Worksheet.SlidesFound", c.Slides));
		Add<WorksheetWentOn>(c => new SlideContent("Worksheet.WentOn", c.Slide));
		Add<WorksheetSlidesSaved>(c => new SavedSlidesContent("Worksheet.SlidesSaved", c.Slides, c.Total));
		Add<WorksheetStartedOver>(_ => new PlainContent("Worksheet.StartedOver"));
		Add<WorksheetSlideLinksRemoved>(_ => new PlainContent("Worksheet.SlideLinksRemoved"));
		Add<WorksheetSaved>(c => new SavedContent("Worksheet.Saved", c.Path, c.Slides));
		Add<WorksheetNothingToCreate>(_ => new PlainContent("Worksheet.NothingToCreate"));
		Add<RowStarted>(_ => new PlainContent("Row.Started"));
		Add<RowDone>(c => new RowDoneContent("Row.Done", c.Slide, new Share(c.Texts.Filled, c.Texts.Total),
			new Share(c.Images.Filled, c.Images.Total), c.Warnings, Seconds(c.Time)));
		Add<ItemColumnBlank>(c => new ItemColumnContent("Item.ColumnBlank", Of(c.Item), c.Column));
		Add<ItemColumnError>(c => new ItemErrorContent("Item.ColumnError", Of(c.Item), c.Column, c.Error));
		Add<ItemColumnFailed>(c => new ItemCauseContent("Item.ColumnFailed", Of(c.Item), ProblemNames.ToWire(c.Cause)));
		Add<ItemNextColumn>(c => new ItemColumnContent("Item.NextColumn", Of(c.Item), c.Column));
		Add<ItemDownloading>(c => new ItemColumnContent("Item.Downloading", Of(c.Item), c.Column));
		Add<ItemTryFailed>(c => new ItemStatusContent("Item.TryFailed", Of(c.Item), c.Status));
		Add<ItemRetrying>(c =>
			new ItemRetryContent("Item.Retrying", Of(c.Item), c.Attempt, c.Total, Seconds(c.Delay)));
		Add<ItemNetworkLost>(c => new Protocol.Contract.ItemContent("Item.NetworkLost", Of(c.Item)));
		Add<ItemNetworkBack>(c => new Protocol.Contract.ItemContent("Item.NetworkBack", Of(c.Item)));
		Add<ItemDownloaded>(c => new ItemDownloadContent("Item.Downloaded", Of(c.Item), c.Bytes, Seconds(c.Time)));
		Add<ItemReused>(c => new Protocol.Contract.ItemContent("Item.Reused", Of(c.Item)));
		Add<ItemCropSkipped>(c => new ItemCropContent("Item.CropSkipped", Of(c.Item), CropOf(c.Crop)));
		Add<ItemCropFailed>(c => new ItemCropFailedContent("Item.CropFailed", Of(c.Item), CropOf(c.Crop),
			c.FaceDetection ? CropFailure.FaceDetection : CropFailure.Processing));
		Add<ItemCropped>(c => new ItemCropContent("Item.Cropped", Of(c.Item), CropOf(c.Crop)));
		Add<ItemDownloadedAhead>(c => new ItemColumnDownloadContent("Item.DownloadedAhead", Of(c.Item), c.Column,
			c.Bytes, Seconds(c.Time)));
		Add<ItemAheadFailed>(c => new ItemColumnStatusContent("Item.AheadFailed", Of(c.Item), c.Column, c.Status));
		Add<ItemStandIn>(c => new ItemStandInContent("Item.StandIn", Of(c.Item), c.Columns, c.Missing));
		Add<ItemNextCrop>(c => new ItemCropContent("Item.NextCrop", Of(c.Item), CropOf(c.Crop)));
		Add<ItemFilled>(c => new ItemColumnContent("Item.Filled", Of(c.Item), c.Column));
		Add<ItemConditional>(c => new Protocol.Contract.ItemContent("Item.Conditional", Of(c.Item)));
		Add<ItemMissing>(c => new ItemMissingContent("Item.Missing", Of(c.Item), c.Columns, (ItemResult)c.Result));
		Add<ItemUnbound>(c => new Protocol.Contract.ItemContent("Item.Unbound", Of(c.Item)));
	}

	/// <summary>Checks whether a type of log content has a wire form.</summary>
	public static bool Lists(Type content)
	{
		return Contents.ContainsKey(content);
	}

	/// <summary>The wire form of what a log line says: a problem, a listed content or nothing.</summary>
	public static Protocol.Contract.LogContent? Content(object? content)
	{
		return content switch
		{
			SlideFiller.Shared.Problem problem => ProblemNames.ToWire(problem),
			not null when Contents.TryGetValue(content.GetType(), out var convert) => convert(content),
			_ => null
		};
	}

	/// <summary>A line of the log of a run.</summary>
	/// <param name="line">The line.</param>
	/// <param name="run">The run of the log.</param>
	public static Protocol.Contract.LogLine Line(LogLine line, string run)
	{
		var at = line.At.ToDictionary(level => level.Key, level => level.Value);
		var worksheet = at.GetValueOrDefault("worksheet")?.ToString();
		var workbook = at.GetValueOrDefault("workbook")?.ToString();
		var template = at.GetValueOrDefault("template")?.ToString();
		return new Protocol.Contract.LogLine(checked((int)line.Number), line.Timestamp, (LineLevel)line.Level,
			new At(run, template, workbook, worksheet, at.GetValueOrDefault("row") as int?), line.Attempt,
			Content(line.Content), line.Message, line.Error);
	}

	public static Protocol.Contract.SystemLine Line(SystemLine line)
	{
		return new Protocol.Contract.SystemLine(checked((int)line.Number), line.Timestamp, (LineLevel)line.Level,
			line.Message, line.Error);
	}

	public static Settings Of(Setting setting)
	{
		var network = setting.Network;
		var proxy = network.Proxy;
		var retry = network.Retry;
		return new Settings(new PerformanceSettings(setting.Performance.MaxConcurrentWorksheets),
			new NetworkSettings(
				new ProxySettings(proxy.UseProxy, proxy.ProxyAddress, proxy.Domain, proxy.Username, proxy.Password),
				new RetrySettings(retry.MaxRetries, retry.Timeout, retry.MaxRetryDelay), network.MaxDownloadBytes,
				network.MaxBytesPerSecond),
			new PreviewSettings(setting.Preview.FallbackFont, setting.Preview.MaxConcurrentPreviews),
			new UpdateSettings(setting.Update.AutoUpdate, setting.Update.ChannelOf(AppRelease.Version)));
	}

	public static UpdateState Of(Domain.Updates.UpdateState state)
	{
		return new UpdateState(state.Status, state.LastChecked, state.Release, state.Downloaded,
			state.Error is null ? null : ProblemNames.ToWire(state.Error));
	}

	private static Item Of(LogItem item)
	{
		return new Item((ItemKind)item.Kind, item.Name);
	}

	// A tenth of a second is as exact as anyone reads it.
	private static double Seconds(TimeSpan time)
	{
		return Math.Round(time.TotalSeconds, 1);
	}

	private static Crop CropOf(RoiOption crop)
	{
		return crop switch
		{
			AnchorOption anchor => new AnchorCrop(new Point(anchor.Ratio.X, anchor.Ratio.Y),
				new Point(anchor.Pivot.X, anchor.Pivot.Y), anchor.Type),
			InterestOption interest => new InterestCrop(interest.Type),
			_ => throw new ArgumentException("Unknown kind of crop.")
		};
	}

	private static void Add<T>(Func<T, Protocol.Contract.LogContent> convert) where T : Application.Logging.Models.LogContent
	{
		Contents.Add(typeof(T), content => convert((T)content));
	}
}
