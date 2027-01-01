/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Generation
 * File: SharedDownload.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using SlideFiller.Domain.Generation.Jobs;

namespace SlideFiller.Application.Generation.Services;

/// <summary>Something that happened while a picture was fetched.</summary>
internal abstract record DownloadStep
{
	// What a row that takes this step is at.
	public RowStage Stage => this is NetworkLost ? RowStage.WaitingForNetwork : RowStage.Downloading;

	/// <summary>Whether a row is told to be at this step; a file that is there is no work.</summary>
	public bool IsWork => this is not (Finished or Reused or DoneAhead or FailedAhead);

	/// <summary>The link is asked, or someone already asks it.</summary>
	public sealed record Started : DownloadStep;

	/// <summary>A try failed, and another one comes.</summary>
	/// <param name="Status">The HTTP status, when the server answered.</param>
	public sealed record TryFailed(int? Status) : DownloadStep;

	/// <summary>The wait before a new try begins.</summary>
	/// <param name="Attempt">Which of the new tries it is, from 1.</param>
	/// <param name="Total">How many there are at most.</param>
	/// <param name="Delay">The wait.</param>
	public sealed record Retrying(int Attempt, int Total, TimeSpan Delay) : DownloadStep;

	/// <summary>The work stands still until the network is back.</summary>
	public sealed record NetworkLost : DownloadStep;

	/// <summary>The network is back.</summary>
	public sealed record NetworkBack : DownloadStep;

	/// <summary>The file was downloaded.</summary>
	/// <param name="Bytes">Its size.</param>
	/// <param name="Time">How long the download took.</param>
	public sealed record Finished(long Bytes, TimeSpan Time) : DownloadStep;

	/// <summary>The file was already there.</summary>
	public sealed record Reused : DownloadStep;

	/// <summary>The file was downloaded before its row came for it.</summary>
	/// <param name="Bytes">Its size.</param>
	/// <param name="Time">How long the download took.</param>
	public sealed record DoneAhead(long Bytes, TimeSpan Time) : DownloadStep;

	/// <summary>The link failed before its row came for it.</summary>
	/// <param name="Status">The HTTP status, when the server answered.</param>
	public sealed record FailedAhead(int? Status) : DownloadStep;
}

/// <summary>
///     Work several rows wait for, which starts once. Everyone who waits sees its steps. Work ahead and the first row also
///     get those from before they came, because a download that was started ahead was started for that row.
/// </summary>
/// <param name="work">The work, given where to tell its steps.</param>
internal sealed class SharedDownload<T>(Func<Action<DownloadStep>, Task<T>> work)
{
	private readonly Lock _lock = new();
	private readonly List<Action<DownloadStep>> _watchers = [];
	private List<DownloadStep>? _untold = [];
	private Task<T>? _task;

	/// <summary>The work, which the first call starts.</summary>
	public Task<T> Task
	{
		get
		{
			lock (_lock)
			{
				if (_task is not null) return _task;
				// The work leaves this thread at once, so nothing of it runs under the lock.
				_task = work(Tell);
				// Work that is over must not keep the rows that waited in memory.
				_ = _task.ContinueWith(_ => Forget(), TaskScheduler.Default);
				return _task;
			}
		}
	}

	/// <summary>Whether what happens still has to be told: it goes on, or nobody has seen it yet.</summary>
	public bool HasNews
	{
		get
		{
			lock (_lock) return _untold is not null || _task is not { IsCompleted: true };
		}
	}

	/// <summary>Whether the work is over and no row has seen it, so it was all done ahead.</summary>
	public bool IsDoneUnseen
	{
		get
		{
			lock (_lock) return _untold is not null && _task is { IsCompleted: true };
		}
	}

	/// <summary>Tells the steps from now on, and until a row has watched also those from before.</summary>
	/// <param name="watch">Receives each step, one at a time.</param>
	/// <param name="isAhead">Whether no row waits yet, so the first row still has to be told.</param>
	public void Watch(Action<DownloadStep> watch, bool isAhead = false)
	{
		lock (_lock)
		{
			foreach (var step in _untold ?? []) watch(step);
			if (!isAhead) _untold = null;
			if (_task is not { IsCompleted: true }) _watchers.Add(watch);
		}
	}

	private void Tell(DownloadStep step)
	{
		lock (_lock)
		{
			_untold?.Add(step);
			foreach (var watch in _watchers) watch(step);
		}
	}

	private void Forget()
	{
		lock (_lock) _watchers.Clear();
	}
}
