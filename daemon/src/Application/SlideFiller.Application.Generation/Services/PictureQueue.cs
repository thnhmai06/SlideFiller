/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Generation
 * File: PictureQueue.cs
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
using SlideFiller.Application.Logging.Ports;
using SlideFiller.Domain.Documents.Workbooks;
using SlideFiller.Domain.Generation.Jobs;
using SlideFiller.Domain.Generation.Recipes;

namespace SlideFiller.Application.Generation.Services;

/// <summary>A shape of the slide that gets a picture.</summary>
/// <param name="Instruction">Where the picture comes from.</param>
/// <param name="Shape">The position of the shape among the shapes of the slide.</param>
/// <param name="Name">The name of the shape.</param>
/// <param name="Size">The size of its frame.</param>
internal readonly record struct PictureFrame(ImageInstruction Instruction, int Shape, string Name, Size Size);

/// <summary>
///     Gives the pictures of a worksheet, row after row and frame after frame, and prepares the next ones meanwhile.
/// </summary>
/// <param name="picker">Finds and cuts a picture.</param>
/// <param name="rows">The cells of all rows.</param>
/// <param name="first">The first row that needs pictures.</param>
/// <param name="rowsAhead">How many rows after the one at work are prepared.</param>
/// <param name="logOf">Gets the log of a row.</param>
/// <param name="report">Tells what the picture that is waited for is at, with its row.</param>
/// <param name="ct">Stops the work on all pictures.</param>
internal sealed class PictureQueue(
	PicturePicker picker,
	IReadOnlyList<IReadOnlyDictionary<ColumnIdentifier, string>> rows,
	int first,
	int rowsAhead,
	Func<int, ILog> logOf,
	Action<int, RowStage> report,
	RowsAhead ahead,
	Func<SlidePicture, StagedPicture> stage,
	Action<StagedPicture> drop,
	CancellationToken ct) : IAsyncDisposable
{
	// Those at work hold a decoded picture each.
	private const int MaxPictures = 8;

	private readonly Queue<Search> _searches = new();
	private readonly CancellationTokenSource _stop = CancellationTokenSource.CreateLinkedTokenSource(ct);
	private int _started;
	private int _taken;

	/// <summary>The frames of every slide.</summary>
	public required IReadOnlyList<PictureFrame> Frames { get; init; }

	private Task _next = Task.CompletedTask;

	/// <summary>Gets the picture of the next frame.</summary>
	public Task<PickedPicture> NextAsync()
	{
		var next = TakeAsync();
		_next = next;
		return next;
	}

	private async Task<PickedPicture> TakeAsync()
	{
		var frames = Frames;
		var last = Math.Min((_taken / frames.Count) + rowsAhead, rows.Count - first - 1);
		while (_searches.Count < MaxPictures && _started / frames.Count <= last)
		{
			_searches.Enqueue(Start(first + (_started / frames.Count), frames[_started % frames.Count]));
			_started++;
		}

		// It stays in the queue until it is there, so that one that is cut off is waited for at the end.
		var picked = await _searches.Peek().WaitAsync().ConfigureAwait(false);
		_searches.Dequeue();
		_taken++;
		return picked;
	}

	/// <summary>Stops the work on the pictures nobody took, and waits for its end.</summary>
	public async ValueTask DisposeAsync()
	{
		// What is cut off here is not done.
		ahead.Close();
		await _stop.CancelAsync().ConfigureAwait(false);
		// A save that failed can leave one waited for, which still changes the queue.
		await _next.ConfigureAwait(ConfigureAwaitOptions.SuppressThrowing);
		await Task.WhenAll(_searches.Select(search => (Task)search.Picked))
			.ConfigureAwait(ConfigureAwaitOptions.SuppressThrowing);
		// Their slides are not made now.
		foreach (var search in _searches)
			if (search.Picked.IsCompletedSuccessfully && search.Picked.Result.Staged is { } staged)
				drop(staged);
		_stop.Dispose();
	}

	private Search Start(int row, PictureFrame frame)
	{
		var log = logOf(row);
		var search = new Search(at => report(row, at), at => ahead.Enter(row, at), log);
		ahead.Begin(row);
		search.Picked = Task.Run(async () =>
		{
			try
			{
				var picked = await picker.PickAsync(frame.Instruction, rows[row], frame.Size,
						new LogItem(LogItemKind.Image, frame.Name), search.Tell, search.Enter, log, _stop.Token)
					.ConfigureAwait(false);
				// Only its file waits for the slide.
				return picked.Image is { } image ? picked with { Image = null, Staged = stage(image) } : picked;
			}
			finally
			{
				// Failed work is over too.
				ahead.End(row);
			}
		}, _stop.Token);
		return search;
	}

	// What happened is told only once its slide waits for it, so the log of a row begins with its start. Until then what
	// it is at is told as work ahead.
	private sealed class Search(Action<RowStage> report, Action<RowStage> reportAhead, ILog log)
	{
		private readonly List<ItemContent> _untold = [];
		private readonly Lock _lock = new();
		private bool _isAwaited;
		private RowStage _stage;

		public Task<PickedPicture> Picked { get; set; } = null!;

		public void Enter(RowStage stage)
		{
			lock (_lock)
			{
				_stage = stage;
				if (_isAwaited) report(stage);
				else reportAhead(stage);
			}
		}

		public void Tell(ItemContent step)
		{
			lock (_lock)
			{
				if (_isAwaited) log.Write(LogLevel.Information, step);
				else _untold.Add(step);
			}
		}

		public Task<PickedPicture> WaitAsync()
		{
			lock (_lock)
			{
				_isAwaited = true;
				foreach (var step in _untold) log.Write(LogLevel.Information, step);
				_untold.Clear();
				if (_stage != RowStage.None && !Picked.IsCompleted) report(_stage);
			}

			return Picked;
		}
	}
}
