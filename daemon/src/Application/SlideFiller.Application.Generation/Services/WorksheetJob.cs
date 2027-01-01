/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Generation
 * File: WorksheetJob.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Drawing;
using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Logging;
using SlideFiller.Application.Documents.Logic;
using SlideFiller.Application.Documents.Ports;
using SlideFiller.Application.Generation.Logic;
using SlideFiller.Application.Generation.Messages;
using SlideFiller.Application.Generation.Models;
using SlideFiller.Application.Logging.Ports;
using SlideFiller.Domain.Documents.Presentations;
using SlideFiller.Domain.Documents.Workbooks;
using SlideFiller.Domain.Generation.Jobs;
using SlideFiller.Domain.Generation.Recipes;
using SlideFiller.Domain.Workflows.Jobs;
using SlideFiller.Shared;
using Records = System.Collections.Generic.IReadOnlyList<System.Collections.Generic.IReadOnlyDictionary<
	SlideFiller.Domain.Documents.Workbooks.ColumnIdentifier, string>>;

namespace SlideFiller.Application.Generation.Services;

/// <summary>
///     Turns the rows of one worksheet into the slides of one presentation. Each run compares what was saved with
///     what exists and does what is missing.
/// </summary>
public sealed class WorksheetJob : Workflows.Services.Job<WorksheetState>
{
	private const int PrefetchRows = 3;

	// A picture being cut is decoded, so fewer rows are cut ahead than are downloaded.
	private const int CropRows = 1;

	// Among the warned slides, what is about the worksheet: 0 for the links of the template, this for face detection.
	// shortcut: stored with the next save, so a process that dies before it loses this count; store it at once if that matters.
	private const int FacesWarning = -1;

	private readonly WorksheetFiles _files;
	private readonly WorksheetServices _services;

	// What is being written, for a disk that gets full.
	private string _writing;

	internal WorksheetJob(PresentationPlan output, string folder, WorksheetServices services)
		: base($"{output.TemplateName}/{output.WorkbookName}/{output.Name}", "generation.slides",
			state => new JobProgress(state.Saved, state.Total ?? output.Rows))
	{
		Plan = output;
		_services = services;
		_files = new WorksheetFiles(output.PresentationPath, folder);
		_writing = folder;
	}

	/// <summary>The output this worksheet produces.</summary>
	public PresentationPlan Plan { get; }

	/// <summary>Gets whether a save was cut off and could not be undone yet, so the working folder has to stay.</summary>
	internal bool IsCutOff { get; private set; }

	/// <inheritdoc />
	public override Task RecoverAsync()
	{
		Undo();
		if (IsCutOff) return Task.CompletedTask;

		// Shown only: the stored position must never run ahead of the presentation.
		var waiting = _services.Results.Count(_files.Paths, State.HasFile);
		if (waiting > 0) Show(new WorksheetState(State.Saved + waiting, State.Total), Warnings);
		return Task.CompletedTask;
	}

	private void Undo()
	{
		IsCutOff = true;
		IsCutOff = !_services.Results.Recover(_files.Paths);
	}

	/// <inheritdoc />
	public override async Task DiscardAsync()
	{
		try
		{
			Undo();
		}
		catch (Exception ex) when (IsRefusal(ex))
		{
			Log.Write(LogLevel.Debug, "Undoing a save failed.", ex);
		}

		// What undoes a save is in the working folder. The next start of the daemon tries again.
		if (IsCutOff) Log.Write(LogLevel.Warning, "The save that was cut off could not be undone yet.");
		else _files.Discard(_services.Files, Log);
	}

	/// <inheritdoc />
	public override async Task<Problem?> RunAsync(CancellationToken ct)
	{
		try
		{
			return await ProduceAsync(ct).ConfigureAwait(false);
		}
		catch (Exception ex) when (IsRefusal(ex))
		{
			Log.Write(LogLevel.Debug, "Writing failed.", ex);
			if (DiskFullProblem.Caused(ex)) return new DiskFullProblem(_writing);
			if (_writing != Plan.PresentationPath)
			{
				if (_services.Files.CanWriteTo(_writing)) throw;
				return new NotWritableProblem(_writing);
			}

			if (!_services.Files.DirectoryExists(SaveFolder) || !_services.Files.CanWriteTo(SaveFolder))
				return new PresentationProblem.FolderNotWritable(SaveFolder);
			if (IsHeld(Plan.PresentationPath)) return new PresentationProblem.Locked(Plan.PresentationPath);
			throw;
		}
	}

	private string SaveFolder => Path.GetDirectoryName(Plan.PresentationPath)!;

	private async Task<Problem?> ProduceAsync(CancellationToken ct)
	{
		// Held until the worksheet stops, so a program that has it open is noticed before any work is done and none can
		// write to it meanwhile.
		// One that runs anew comes for its files again.
		((GenerationRun)Workflow).Expect(this);
		_writing = Plan.PresentationPath;
		Undo();
		if (IsCutOff) return new PresentationProblem.FolderNotWritable(SaveFolder);
		using var file = _services.Results.Open(_files.Paths);
		if (!file.Exists && !_services.Files.CanWriteTo(SaveFolder))
			return new PresentationProblem.FolderNotWritable(SaveFolder);
		_writing = _files.Folder;

		if (!(await ReadRecordsAsync(ct).ConfigureAwait(false)).TryGet(out var sheet, out var problem))
			return problem;
		Log.Write(LogLevel.Information, new WorksheetRead(sheet.Records.Count));

		var templateId = Plan.Template.Presentation;
		var group = ((GenerationRun)Workflow).TemplateSource(this);
		var entered = await group.EnterAsync(this, ct).ConfigureAwait(false);
		if (!entered.TryGet(out var use, out problem)) return problem;
		using var shared = use;

		var sample = group.File;
		var index = Plan.Template.Slide.Index;
		if (index > sample.SlideCount) return new TemplateProblem.InvalidSlide(templateId.Path, index);

		// Kept open for the rest of the run: every slide is copied out of it.
		using var reading = sample.OpenSlide(index);
		((GenerationRun)Workflow).TellTemplateOpened(this);
		return await GoOnAsync(file, sheet, sample, reading.Slide, ct).ConfigureAwait(false);
	}

	// Makes the slides that the file does not have yet.
	private async Task<Problem?> GoOnAsync(IPresentationFile file, SheetRows sheet, ITemplateSample sample,
		ReadOnlySlide source, CancellationToken ct)
	{
		var files = _services.Files;
		var template = Plan.Template;
		var total = sheet.Records.Count;
		var state = State;
		// A file this worksheet did not begin is an older result, which stays until the first save.
		var hasFile = state.HasFile && file.Exists;
		if (hasFile && file.Read() is { } problem) return problem;
		var saved = hasFile ? file.SlideCount : 0;

		if (state.Total is { } before && before != total)
			Log.Write(LogLevel.Information, new WorksheetRowsChanged(before, total));

		// Slides that waited for a save when the process died, with the warnings of each.
		var waiting = file.TakeOver(Key(sample, sheet));
		// The slides are counted, never compared: slide n is row n.
		var made = saved + waiting.Count;
		if (made == 0 && total == 0)
		{
			_files.Discard(files, Log);
			Log.Write(LogLevel.Information, new WorksheetNothingToCreate());
			await SaveAsync(new WorksheetState(0, 0), 0).ConfigureAwait(false);
			return null;
		}

		if (made < total && hasFile && !file.Accepts(source))
			return new TemplateProblem.Changed(template.Presentation.Path, template.Slide.Index);

		var (warned, missing) = await BeginAsync(state, sheet, source, saved, waiting, hasFile).ConfigureAwait(false);

		// Pictures that waited for a slide that never came belong to slides that are made again.
		if (waiting.Count == 0) _files.Discard(files, Log);
		if (saved < total)
		{
			files.CreateDirectory(_files.Folder);
			using var working = sample.CreatePresentation();
			await MakeSlidesAsync(file, working, source, sheet, (saved, made), warned, missing, ct)
				.ConfigureAwait(false);
		}

		Log.Write(LogLevel.Information, new WorksheetSaved(Plan.PresentationPath, Math.Max(total, made)));
		_files.Discard(files, Log);
		return null;
	}

	// What the slides are made from: waiting slides of anything else are of no use.
	private string Key(ITemplateSample sample, SheetRows sheet)
	{
		var texts = Plan.TextInstructions.Select(text =>
			$"{string.Join(',', text.Placeholders.Order(StringComparer.Ordinal))}={string.Join(',', text.Columns)}");
		var images = Plan.ImageInstructions.Select(image =>
			$"{string.Join(',', image.Shapes.Select(shape => shape.Name).Order(StringComparer.Ordinal))}=" +
			$"{string.Join(',', image.Columns)};{string.Join(',', image.Edit.RoiOptions)};{image.FallbackImagePath}");
		var all = string.Join('\n',
		[
			sample.Version, $"{Plan.Template.Slide.Index} {Plan.FillNotes}", string.Join('|', texts),
			string.Join('|', images), string.Join(',', sheet.Numbers)
		]);
		return Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(all)));
	}

	// Tells what is known before the first new slide, and stores it with the slides that are in the file.
	private async Task<(List<int> Warned, string[] Missing)> BeginAsync(WorksheetState state, SheetRows sheet,
		ReadOnlySlide source, int saved, IReadOnlyList<int> waiting, bool hasFile)
	{
		var total = sheet.Records.Count;
		var made = saved + waiting.Count;
		var isDone = made >= total;
		var isGone = !hasFile && state.Saved > 0;
		if (isGone) Log.Write(LogLevel.Information, new WorksheetStartedOver());
		if (made > 0) Log.Write(LogLevel.Information, new WorksheetSlidesFound(made));
		if (!isDone && (isGone || made > 0)) Log.Write(LogLevel.Information, new WorksheetWentOn(made + 1));

		// The warnings of the slides that are made again go with them; those of the waiting ones come with them.
		var warned = (state.Warned ?? []).Where(slide => slide <= saved)
			.Concat(waiting.SelectMany((warnings, i) => Enumerable.Repeat(saved + i + 1, warnings))).ToList();
		if (!isDone && source.Uncopyable.Count > 0 && !warned.Contains(0))
		{
			Log.Write(LogLevel.Warning, new WorksheetSlideLinksRemoved());
			warned.Add(0);
		}

		// Slides that are all there were checked when they were made.
		var missing = isDone ? state.Missing ?? [] : TellMissing(sheet, source, state.Missing);
		await SaveAsync(new WorksheetState(saved, Math.Max(total, saved), hasFile, [.. warned], missing),
				warned.Count + missing.Length)
			.ConfigureAwait(false);
		if (waiting.Count > 0) Show(new WorksheetState(made, total), warned.Count + missing.Length);
		return (warned, missing);
	}

	private bool IsHeld(string path)
	{
		if (!_services.Files.FileExists(path)) return false;

		try
		{
			_services.Files.LockFile(path).Dispose();
			return false;
		}
		catch (Exception ex) when (IsRefusal(ex))
		{
			return true;
		}
	}

	private static bool IsRefusal(Exception exception)
	{
		return exception is IOException or UnauthorizedAccessException;
	}

	// The rows of the run with their numbers in the worksheet, and its headers.
	private sealed record SheetRows(
		IReadOnlyList<int> Numbers,
		Records Records,
		IReadOnlyList<IReadOnlySet<ColumnIdentifier>> Errors,
		IReadOnlyDictionary<ColumnIdentifier, int> Headers,
		IReadOnlySet<ColumnIdentifier> Duplicates);

	// The placeholders of the template slide, those of them that are written outside every block, and the boxes they are in.
	private sealed record SlidePlaceholders(
		IReadOnlyList<string> All, IReadOnlySet<string> Shown, IReadOnlyList<ReadOnlyTextBox> Boxes);

	#region Files

	// The rows are read at once and the workbook closed, so the user can edit it while the slides are made.
	private async Task<Result<SheetRows>> ReadRecordsAsync(CancellationToken ct)
	{
		var (book, sheet, columns, filter) = Plan.Source;
		var entered = await ((GenerationRun)Workflow).WorkbookSource(this).EnterAsync(this, ct).ConfigureAwait(false);
		if (!entered.TryGet(out var use, out var problem)) return problem;
		using var shared = use;
		var opened = await _services.Workbooks.OpenWorkbookAsync(book, ct).ConfigureAwait(false);
		if (!opened.TryGet(out var workbook, out problem)) return problem;

		using (workbook)
		{
			((GenerationRun)Workflow).TellWorkbookOpened(this);
			if (workbook.GetWorksheet(sheet) is not { } worksheet)
				return new WorksheetProblem.NotFound(book.Path, sheet.Name);
			if (filter is { IsValid: false }) return new WorksheetProblem.InvalidRowFilter(book.Path, sheet.Name);

			var headers = WorksheetRows.FilterColumns(WorksheetRows.BuildHeaderToIndexMap(worksheet), columns);
			var duplicates = WorksheetRows.Duplicates(worksheet);
			var count = Math.Max(0, worksheet.RowCount - 1);
			var rows = (filter?.GetIndices(count) ?? Enumerable.Range(1, count)).ToList();
			return new SheetRows(rows, WorksheetRows.ReadRows(worksheet, headers, rows),
				WorksheetRows.ReadErrors(worksheet, headers, rows), headers, duplicates);
		}
	}

	#endregion

	#region Slides

	private async Task MakeSlidesAsync(IPresentationFile file, Presentation working, ReadOnlySlide source,
		SheetRows sheet, (int Saved, int Made) slides, List<int> warned, string[] missing, CancellationToken ct)
	{
		var records = sheet.Records;
		var total = records.Count;
		var images = ((GenerationRun)Workflow).Images;
		var picker = new PicturePicker(_services.Files, _services.ImageLoader, _services.Cropper, images,
			Plan.AllowLocalPaths);
		var placeholders = FindPlaceholders(source);
		var clock = new SaveClock(_services.Time);
		var (saved, done) = slides;
		var ahead = new RowsAhead(done, (i, status, stage) => Report(sheet.Numbers[i], status, stage), ct);
		await using var pictures = new PictureQueue(picker, records, done, CropRows,
			i => Log.At("row", sheet.Numbers[i]),
			(i, stage) => Report(sheet.Numbers[i], RowStatus.Processing, stage), ahead,
			image => _files.Stage(_services.Files, image),
			staged => _files.Drop(_services.Files, staged), ct) { Frames = FindFrames(source) };

		// Nobody knows how long the network stays away, so what is made is saved before the wait.
		async Task<PickedPicture> NextPictureAsync()
		{
			var next = pictures.NextAsync();
			if (done > saved && await Task.WhenAny(next, images.NetworkLost).ConfigureAwait(false) != next)
				await SaveSlidesAsync().ConfigureAwait(false);
			return await next.ConfigureAwait(false);
		}

		async Task SaveSlidesAsync()
		{
			_writing = Plan.PresentationPath;
			if (!State.HasFile)
			{
				if (file.Exists) Log.Write(LogLevel.Information, new WorksheetReplaced(Plan.PresentationPath));
				file.Replace();
			}

			// The warnings go first: should the process die before the state is saved, the slides are counted from the
			// file, and these say what went wrong on them.
			await StoreAsync(new WorksheetState(saved, total, true, [.. warned], missing)).ConfigureAwait(false);
			clock.Time(() => file.Save(working));
			saved = done;
			_writing = _files.Folder;
			await SaveAsync(new WorksheetState(saved, total, true, [.. warned], missing), warned.Count + missing.Length)
				.ConfigureAwait(false);
			if (saved < total) Log.Write(LogLevel.Information, new WorksheetSlidesSaved(saved, total));
		}

		try
		{
			for (var i = slides.Made; i < total; i++)
			{
				// Pausing is cancelling: the worksheet stops between slides and goes on from what it saved.
				ct.ThrowIfCancellationRequested();

				var number = i + 1;
				// The number in the worksheet, before the filter; the slide is the position in the presentation.
				var row = sheet.Numbers[i];
				var log = Log.At("row", row);
				var begun = _services.Time.GetTimestamp();
				log.Write(LogLevel.Information, new RowStarted());
				ahead.Turn(i);
				Report(row, RowStatus.Processing);
				PrefetchAhead(records, i, images, ahead);

				var values = BuildRowTexts(records[i], sheet.Errors[i], Plan.TextInstructions);
				var (texts, empty) = TellTexts(values, placeholders, log);
				var (picked, shapes, unplaced) = await PickPicturesAsync(pictures.Frames, NextPictureAsync, records[i], log)
					.ConfigureAwait(false);

				// Told here, on the one thread of the worksheet, so once whatever the pictures do at once.
				if (picked.Any(picture => picture.FaceModelUnreadable is not null) && !warned.Contains(FacesWarning))
				{
					Log.Write(LogLevel.Warning, new WorksheetFacesUnavailable(
						picked.Any(picture => picture.FaceModelUnreadable == true)));
					warned.Add(FacesWarning);
				}

				// Added once nothing has to be waited for any more, so a save in between finds whole slides only.
				var slide = working.AddSlide(source);
				FillTexts(slide, values);
				PlacePictures(slide, pictures.Frames, picked);
				// Packed and set aside at once, so memory holds one slide at a time.
				file.Keep(working, empty + unplaced);
				warned.AddRange(Enumerable.Repeat(number, empty + unplaced));
				done = number;
				// Live progress only: the saved position must never run ahead of the presentation.
				Show(new WorksheetState(done, total), warned.Count + missing.Length);
				log.Write(LogLevel.Information, new RowDone(number, texts, shapes, empty + unplaced,
					_services.Time.GetElapsedTime(begun)));

				if (done == total || clock.IsDue)
				{
					Report(row, RowStatus.Processing, RowStage.SavingSlide);
					await SaveSlidesAsync().ConfigureAwait(false);
				}

				Report(row, RowStatus.Done, slide: number);
			}

			// Slides that all waited from before.
			if (done > saved) await SaveSlidesAsync().ConfigureAwait(false);
		}
		catch (OperationCanceledException) when (ct.IsCancellationRequested && done > saved)
		{
			// Keep every finished slide.
			try
			{
				await SaveSlidesAsync().ConfigureAwait(false);
			}
			catch (Exception ex) when (!DiskFullProblem.Caused(ex))
			{
				Log.Write(LogLevel.Warning, "Could not save on pause; the slides since the last save will be remade.",
					ex);
			}

			throw;
		}
	}

	private void FillTexts(Slide slide, IReadOnlyDictionary<string, RowText> texts)
	{
		var values = texts.ToDictionary(text => text.Key, text => text.Value.Value);
		foreach (var box in slide.TextBoxes) _services.Text.Compose(box, values);
		if (Plan.FillNotes && slide.Notes is { } notes) _services.Text.Compose(notes, values);
	}

	private (FilledShare Share, int Warnings) TellTexts(IReadOnlyDictionary<string, RowText> texts,
		SlidePlaceholders placeholders, ILog log)
	{
		var values = texts.ToDictionary(text => text.Key, text => text.Value.Value);
		var (filled, total, warnings) = (0, 0, 0);
		IReadOnlySet<string>? missed = null;
		foreach (var name in placeholders.All)
		{
			if (!texts.TryGetValue(name, out var text)) continue;

			total++;
			var item = new LogItem(LogItemKind.Text, name);
			TellSkipped(item, text, log);
			if (text.Column is { } column)
			{
				log.Write(LogLevel.Information, new ItemFilled(item, column));
				filled++;
			}
			// A blank cell is what the block is for, unless it leaves a gap in the block of another name. An error is not.
			else if (!placeholders.Shown.Contains(name) && text.Skipped.All(skipped => skipped.Error is null)
			         && !(missed ??= _services.Text.FindMissed(placeholders.Boxes, values)).Contains(name))
			{
				if (text.Skipped.Count > 0) log.Write(LogLevel.Information, new ItemConditional(item));
				filled++;
			}
			// Columns the worksheet does not have were told once for the whole worksheet.
			else if (text.Skipped.Count > 0)
			{
				log.Write(LogLevel.Warning,
					new ItemMissing(item, [.. text.Skipped.Select(skipped => skipped.Column)], LogItemResult.Empty));
				warnings++;
			}
		}

		return (new FilledShare(filled, total), warnings);
	}

	private static void TellSkipped(LogItem item, RowText text, ILog log)
	{
		for (var i = 0; i < text.Skipped.Count; i++)
		{
			var (column, error) = text.Skipped[i];
			log.Write(LogLevel.Information,
				error is null ? new ItemColumnBlank(item, column) : new ItemColumnError(item, column, error));
			var next = i + 1 < text.Skipped.Count ? text.Skipped[i + 1].Column : text.Column;
			if (next is not null) log.Write(LogLevel.Information, new ItemNextColumn(item, next));
		}
	}

	private SlidePlaceholders FindPlaceholders(ReadOnlySlide source)
	{
		List<ReadOnlyTextBox> boxes = [.. source.TextBoxes];
		if (Plan.FillNotes && source.Notes is { } notes) boxes.Add(notes);
		return new SlidePlaceholders(
			[
				.. source.Placeholders.Concat(Plan.FillNotes ? source.NotePlaceholders : [])
					.Distinct(StringComparer.OrdinalIgnoreCase)
			],
			_services.Text.FindShown(boxes), boxes);
	}

	// Looks for what does not fit between the recipe and the files as they are now, and logs what the log was not told yet.
	private string[] TellMissing(SheetRows sheet, ReadOnlySlide source, string[]? told)
	{
		var found = MissingNames.In(
			(Plan.Source.Workbook.Path, Plan.Source.Worksheet.Name, sheet.Headers, sheet.Duplicates),
			(Plan.Template.Presentation.Path, Plan.Template.Slide.Index, source.Placeholders,
				source.NotePlaceholders, source.Shapes.Where(shape => shape.HasImage).Select(shape => shape.Name)),
			Plan.TextInstructions, Plan.ImageInstructions, Plan.FillNotes);
		foreach (var (key, problem) in found)
			if (told?.Contains(key) != true)
				Log.Write(LogLevel.Warning, problem);
		var keys = found.Select(item => item.Key).ToHashSet();

		var instructed = Plan.TextInstructions.SelectMany(text => text.Placeholders)
			.ToHashSet(StringComparer.OrdinalIgnoreCase);
		foreach (var name in FindPlaceholders(source).All.Where(name => !instructed.Contains(name)))
			if (keys.Add($"Unbound:{name}") && told?.Contains($"Unbound:{name}") != true)
				Log.Write(LogLevel.Warning, new ItemUnbound(new LogItem(LogItemKind.Text, name)));

		// Another column of the same instruction stands in for these, so they are no warning and are told at the start only.
		if (told is null) TellStandIns(sheet, source, keys);
		return [.. keys];
	}

	private void TellStandIns(SheetRows sheet, ReadOnlySlide source, HashSet<string> warned)
	{
		var placeholders = FindPlaceholders(source).All;
		foreach (var instruction in Plan.TextInstructions)
			Tell(instruction.Columns, LogItemKind.Text,
				placeholders.Where(name => instruction.Placeholders.Contains(name, StringComparer.OrdinalIgnoreCase)));
		foreach (var instruction in Plan.ImageInstructions)
			Tell(instruction.Columns, LogItemKind.Image, source.Shapes
				.Where(shape => shape.HasImage && instruction.Shapes.Contains(shape.Identifier))
				.Select(shape => shape.Name).Distinct());
		return;

		void Tell(IReadOnlyList<ColumnIdentifier> columns, LogItemKind kind, IEnumerable<string> names)
		{
			string[] used = [.. columns.Where(sheet.Headers.ContainsKey).Select(column => column.Name)];
			string[] missing =
			[
				.. columns.Where(column => !sheet.Headers.ContainsKey(column) && !warned.Contains($"Column:{column.Name}"))
					.Select(column => column.Name)
			];
			if (used.Length == 0 || missing.Length == 0) return;
			foreach (var name in names)
				Log.Write(LogLevel.Information, new ItemStandIn(new LogItem(kind, name), used, missing));
		}
	}

	// Every slide is a copy of the template slide, so its frames are those of all.
	private List<PictureFrame> FindFrames(ReadOnlySlide source)
	{
		// Several shapes may carry the same name: each gets the picture, cropped to its own frame.
		return
		[
			.. from instruction in Plan.ImageInstructions
			from item in source.Shapes.Select((shape, index) => (Shape: shape, Index: index))
			where item.Shape.HasImage && instruction.Shapes.Contains(item.Shape.Identifier)
			select new PictureFrame(instruction, item.Index, item.Shape.Name, new Size(
				Math.Max(1, (int)Math.Round(item.Shape.Bounds.Width, MidpointRounding.AwayFromZero)),
				Math.Max(1, (int)Math.Round(item.Shape.Bounds.Height, MidpointRounding.AwayFromZero))))
		];
	}

	private static async Task<(List<PickedPicture> Pictures, FilledShare Share, int Warnings)> PickPicturesAsync(
		IReadOnlyList<PictureFrame> frames, Func<Task<PickedPicture>> next,
		IReadOnlyDictionary<ColumnIdentifier, string> record, ILog log)
	{
		var pictures = new List<PickedPicture>(frames.Count);
		var (filled, warnings) = (0, 0);
		foreach (var (instruction, _, name, _) in frames)
		{
			var picked = await next().ConfigureAwait(false);
			pictures.Add(picked);
			if (picked.Column is not null)
			{
				filled++;
				continue;
			}

			// Columns the worksheet does not have were told once for the whole worksheet; a broken alternative was not.
			var columns = instruction.Columns.Where(record.ContainsKey).Select(column => column.Name).ToList();
			if (columns.Count == 0 && (picked.Image is not null || instruction.FallbackImagePath is null)) continue;
			log.Write(LogLevel.Warning, new ItemMissing(new LogItem(LogItemKind.Image, name), columns,
				picked.Image is null ? LogItemResult.TemplatePicture : LogItemResult.AlternativePicture));
			warnings++;
		}

		return (pictures, new FilledShare(filled, frames.Count), warnings);
	}

	private void PlacePictures(Slide slide, IReadOnlyList<PictureFrame> frames, List<PickedPicture> pictures)
	{
		if (frames.Count == 0) return;

		var shapes = slide.Shapes.ToList();
		foreach (var (frame, picked) in frames.Zip(pictures))
			if (picked.Staged is { } image)
				shapes[frame.Shape].LinkImage(_files.Keep(_services.Files, image), image.Area);
	}

	private void Report(int row, RowStatus status, RowStage stage = RowStage.None, int? slide = null)
	{
		Announce(new RowProgressed(Workflow.Name, Plan.TemplateName, Plan.WorkbookName, Plan.Name, row, slide, status, stage));
	}

	internal static IReadOnlyDictionary<string, RowText> BuildRowTexts(
		IReadOnlyDictionary<ColumnIdentifier, string> rowValues, IReadOnlySet<ColumnIdentifier> errors,
		IReadOnlyList<TextInstruction> instructions)
	{
		// As the text engine compares them.
		var result = new Dictionary<string, RowText>(StringComparer.OrdinalIgnoreCase);
		foreach (var instruction in instructions)
		{
			var text = RowValues.GetText(rowValues, errors, instruction.Columns);
			foreach (var placeholder in instruction.Placeholders) result[placeholder] = text;
		}

		return result;
	}

	private void PrefetchAhead(Records records, int currentIndex, ImageCache images, RowsAhead ahead)
	{
		if (Plan.ImageInstructions.Count == 0) return;

		var last = Math.Min(currentIndex + PrefetchRows, records.Count - 1);
		for (var r = currentIndex + 1; r <= last; r++)
			foreach (var instruction in Plan.ImageInstructions)
				if (ImageSourcePolicy.Classify(
					    RowValues.GetSource(records[r], instruction.Columns),
					    Plan.AllowLocalPaths,
					    out var url) == ImageSourceKind.Url)
					_ = GetAheadAsync(images, url!, r, ahead);
	}

	private static async Task GetAheadAsync(ImageCache images, Uri url, int row, RowsAhead ahead)
	{
		ahead.Begin(row);
		await images.Prefetch(url, step =>
		{
			if (step.IsWork) ahead.Enter(row, step.Stage);
		}).ConfigureAwait(false);
		ahead.End(row);
	}

	#endregion
}
