/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Generation
 * File: PicturePicker.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Drawing;
using Microsoft.Extensions.Logging;
using SlideFiller.Application.Generation.Logic;
using SlideFiller.Application.Generation.Models;
using SlideFiller.Application.Images.Ports;
using SlideFiller.Application.Images.Services;
using SlideFiller.Application.Logging.Ports;
using SlideFiller.Application.Storage.Ports;
using SlideFiller.Domain.Documents.Workbooks;
using SlideFiller.Domain.Generation.Jobs;
using SlideFiller.Domain.Generation.Pictures;
using SlideFiller.Domain.Generation.Recipes;
using SlideFiller.Shared;
using Image = SlideFiller.Domain.Images.Image;

namespace SlideFiller.Application.Generation.Services;

/// <summary>The picture one image instruction gives for one row.</summary>
/// <param name="Image">The picture for the slide, or <see langword="null" /> when the template keeps its own.</param>
/// <param name="Column">The column the picture came from, or <see langword="null" /> without one.</param>
/// <param name="Staged">The file the picture waits in for its slide.</param>
/// <param name="FaceModelUnreadable">
///     <see langword="null" /> unless the face detector did not work; then whether its model could not be opened.
/// </param>
internal readonly record struct PickedPicture(SlidePicture? Image, string? Column, StagedPicture? Staged = null,
	bool? FaceModelUnreadable = null);

/// <summary>Picks a picture: the columns in order, then the fallback.</summary>
internal sealed class PicturePicker(
	IFileStore files,
	IImageLoader loader,
	ICropper cropper,
	ImageCache cache,
	bool allowLocalPaths)
{
	// All worksheets together leave half of the processor to the user.
	private static readonly SemaphoreSlim Places = new(Math.Max(1, Environment.ProcessorCount / 2));

	/// <summary>Gets the first source of a row that gives a picture.</summary>
	/// <param name="instruction">The sources and the crops.</param>
	/// <param name="row">The cells of the row.</param>
	/// <param name="size">The size of the frame the picture is cropped to.</param>
	/// <param name="item">The shape the picture is for, as the log names it.</param>
	/// <param name="tell">Told each step.</param>
	/// <param name="enter">Told what it is at.</param>
	/// <param name="log">The log of the row, for technical lines.</param>
	/// <param name="ct">Cancels the wait for a download.</param>
	public async Task<PickedPicture> PickAsync(ImageInstruction instruction,
		IReadOnlyDictionary<ColumnIdentifier, string> row, Size size, LogItem item, Action<ItemContent> tell,
		Action<RowStage> enter, ILog log, CancellationToken ct)
	{
		// Columns the worksheet does not have were told once for the whole worksheet.
		var columns = instruction.Columns.Where(row.ContainsKey).ToList();
		bool? faces = null;
		var failedAhead = false;
		foreach (var column in columns)
		{
			if (column != columns[0]) tell(new ItemNextColumn(item, column.Name));

			var source = row[column].Trim();
			string path;
			switch (ImageSourcePolicy.Classify(source, allowLocalPaths, out var url))
			{
				case ImageSourceKind.LocalFile:
					path = source;
					break;

				case ImageSourceKind.Url:
					failedAhead = false;
					var fetched = await cache.FetchAsync(url!, step => Follow(step, column.Name), ct).ConfigureAwait(false);
					if (!fetched.TryGet(out var file, out var failure))
					{
						// A failure from before the row came was told as that.
						if (!failedAhead)
							tell(new ItemColumnFailed(item,
								failure is PictureProblem picture ? picture with { Column = column.Name } : failure));
						continue;
					}

					path = file;
					break;

				case ImageSourceKind.NotAPicture:
					tell(new ItemColumnFailed(item, new PictureProblem.NotAPicture(column.Name)));
					continue;

				case ImageSourceKind.PathNotFull:
					tell(new ItemColumnFailed(item, new PictureProblem.PathNotFull(column.Name)));
					continue;

				default:
					tell(new ItemColumnBlank(item, column.Name));
					continue;
			}

			if (await CropAsync(path, column.Name).ConfigureAwait(false) is not { } image) continue;
			tell(new ItemFilled(item, column.Name));
			return new PickedPicture(image, column.Name, FaceModelUnreadable: faces);
		}

		if (instruction.FallbackImagePath is not { } fallback) return new PickedPicture(null, null, FaceModelUnreadable: faces);
		var alternative = await CropAsync(fallback, null).ConfigureAwait(false);
		return new PickedPicture(alternative, null, FaceModelUnreadable: faces);

		async Task<SlidePicture?> CropAsync(string path, string? column)
		{
			enter(RowStage.CroppingImage);
			await Places.WaitAsync(ct).ConfigureAwait(false);
			try
			{
				var cut = await CutAsync(path, column, size, instruction.Edit, item, tell,
						unreadable => faces = unreadable || faces == true, log).ConfigureAwait(false);
				if (cut.TryGet(out var image, out var problem)) return image;
				tell(new ItemColumnFailed(item, problem));
				return null;
			}
			finally
			{
				Places.Release();
			}
		}

		void Follow(DownloadStep step, string column)
		{
			failedAhead |= step is DownloadStep.FailedAhead;
			if (step.IsWork) enter(step.Stage);
			tell(step switch
			{
				DownloadStep.Started => new ItemDownloading(item, column),
				DownloadStep.TryFailed failed => new ItemTryFailed(item, failed.Status),
				DownloadStep.Retrying retry => new ItemRetrying(item, retry.Attempt, retry.Total, retry.Delay),
				DownloadStep.NetworkLost => new ItemNetworkLost(item),
				DownloadStep.NetworkBack => new ItemNetworkBack(item),
				DownloadStep.Finished file => new ItemDownloaded(item, file.Bytes, file.Time),
				DownloadStep.DoneAhead file => new ItemDownloadedAhead(item, column, file.Bytes, file.Time),
				DownloadStep.FailedAhead failed => new ItemAheadFailed(item, column, failed.Status),
				_ => new ItemReused(item)
			});
		}
	}

	private async Task<Result<SlidePicture>> CutAsync(string path, string? column, Size size, ImageEditInstruction edit,
		LogItem item, Action<ItemContent> tell, Action<bool> facesFailed, ILog log)
	{
		try
		{
			await using var _ = files.OpenRead(path);
		}
		catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or ArgumentException
			                           or NotSupportedException)
		{
			return new PictureProblem.LinkUnreachable(column);
		}

		Image image;
		try
		{
			image = loader.Open(path);
		}
		catch (Exception ex) when (ex is not OperationCanceledException)
		{
			Explain(log, path, ex);
			return IImageLoader.IsBroken(ex)
				? new PictureProblem.ProcessingFailed(column)
				: new PictureProblem.NotAPicture(column);
		}

		using var opened = image;
		// A picture that already has the proportions of the frame has nothing to crop.
		var fits = Fits(image.Metadata.Size, size);
		var failed = false;
		// One option a time: to tell which one was used, and so that one that fails does not keep the next from its turn.
		for (var i = 0; i < edit.RoiOptions.Count; i++)
		{
			var option = edit.RoiOptions[i];
			if (i > 0) tell(new ItemNextCrop(item, option));
			try
			{
				if (fits) return Finish(path, image, image);

				using var cropped = await cropper.CropAsync(image, size, option).ConfigureAwait(false);
				if (cropped is not null)
				{
					var picture = Finish(path, image, cropped);
					tell(new ItemCropped(item, option));
					return picture;
				}

				tell(new ItemCropSkipped(item, option));
			}
			catch (Exception ex) when (ex is not OperationCanceledException)
			{
				Explain(log, path, ex);
				// Pixels that cannot be read are the fault of the file, and no other crop can help.
				var detector = ex as FaceDetectorException;
				if (detector is null && !IsReadable(image)) break;
				if (detector is not null) facesFailed(detector.ModelUnreadable);
				tell(new ItemCropFailed(item, option, detector is not null));
				failed = true;
			}
		}

		return failed ? new PictureProblem.ProcessingFailed(column) : new PictureProblem.CropFailed(column);
	}

	private static bool IsReadable(Image image)
	{
		try
		{
			image.Encode(Stream.Null);
			return true;
		}
		catch (Exception ex)
		{
			return IImageLoader.IsBroken(ex);
		}
	}

	// The file itself with a crop when any program can show it, because compressing a PNG is most of the work.
	private SlidePicture Finish(string path, Image image, Image cropped)
	{
		if (cropped.Source is { } part)
		{
			using var file = files.OpenRead(path);
			if (OriginalPicture.Read(file) is { } original)
			{
				// Nothing else would tell that the pixels of the file are cut off.
				image.ToPixels(new Size(1, 1));
				var size = image.Metadata.Size;
				return original with
				{
					Area = new RectangleF((float)part.X / size.Width, (float)part.Y / size.Height,
						(float)part.Width / size.Width, (float)part.Height / size.Height)
				};
			}
		}

		var encoded = new MemoryStream();
		cropped.Encode(encoded);
		return new SlidePicture(encoded, ".png", SlidePicture.Whole);
	}

	// Less than one pixel would be cut off.
	private static bool Fits(Size picture, Size frame)
	{
		return Math.Max(
			picture.Width - (picture.Height * (double)frame.Width / frame.Height),
			picture.Height - (picture.Width * (double)frame.Height / frame.Width)) < 1;
	}

	// The path of a local file is the text of a cell, and the library puts it in its messages.
	private static void Explain(ILog log, string path, Exception error)
	{
		log.Write(LogLevel.Debug, $"The picture failed: {error.Message.Replace(path, "<file>")}");
	}
}
