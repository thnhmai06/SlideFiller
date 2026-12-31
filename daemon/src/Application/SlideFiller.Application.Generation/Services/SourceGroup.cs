/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Generation
 * File: SourceGroup.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using SlideFiller.Domain.Workflows.Control;
using SlideFiller.Shared;

namespace SlideFiller.Application.Generation.Services;

/// <summary>A file that several worksheets read, open while one of them uses it or is waiting to.</summary>
/// <param name="worksheets">The worksheets that read this file, as they stand now.</param>
/// <param name="open">Opens the file; each call gives a use of its own, which disposing gives back.</param>
/// <param name="left">What to do once a worksheet has left; <see cref="Sweep" /> when not given.</param>
/// <param name="isKept">
///     Whether the file is opened once and all later worksheets use it as it was then, until the group gives it back.
/// </param>
internal sealed class SourceGroup<TFile>(
	Func<IEnumerable<(object Worksheet, Status Status)>> worksheets,
	Func<CancellationToken, Task<Result<TFile>>> open,
	Action? left = null,
	bool isKept = false) where TFile : class, IDisposable
{
	private readonly Lock _lock = new();

	// One opening at a time, so a kept file is made once.
	private readonly SemaphoreSlim _opening = new(1, 1);

	// Those that are through with the file, some of which are still told as running.
	private readonly HashSet<object> _served = [];
	private TFile? _file;
	private int _users;

	/// <summary>The file, for a worksheet that has entered.</summary>
	public TFile File
	{
		get
		{
			lock (_lock)
			{
				return _file ?? throw new InvalidOperationException("No worksheet holds the file.");
			}
		}
	}

	/// <summary>Takes a worksheet in until the returned use is disposed, and holds the file as it is now.</summary>
	public async Task<Result<SourceUse>> EnterAsync(object worksheet, CancellationToken ct)
	{
		// Counted before the file is opened, so none that leaves meanwhile lets it go.
		lock (_lock)
		{
			_users++;
		}

		var use = new SourceUse(() => Leave(worksheet));
		var isEntered = false;
		try
		{
			if (isKept)
			{
				await _opening.WaitAsync(ct).ConfigureAwait(false);
				try
				{
					if (IsOpen() || await OpenAsync(ct).ConfigureAwait(false) is not { } failure) isEntered = true;
					else return failure;
				}
				finally
				{
					_opening.Release();
				}

				return use;
			}

			if (await OpenAsync(ct).ConfigureAwait(false) is { } problem) return problem;

			isEntered = true;
			return use;
		}
		finally
		{
			if (!isEntered) use.Dispose();
		}
	}

	private bool IsOpen()
	{
		lock (_lock)
		{
			return _file != null;
		}
	}

	private async Task<Problem?> OpenAsync(CancellationToken ct)
	{
		if (!(await open(ct).ConfigureAwait(false)).TryGet(out var file, out var problem)) return problem;

		// The new use comes before the old one goes, so an unchanged file is not loaded again.
		TFile? old;
		lock (_lock)
		{
			(old, _file) = (_file, file);
		}

		old?.Dispose();
		return null;
	}

	/// <summary>Counts on a worksheet again, for one that left and runs anew.</summary>
	public void Expect(object worksheet)
	{
		lock (_lock)
		{
			_served.Remove(worksheet);
		}
	}

	/// <summary>Gives the file back when no worksheet uses it or is still to use it.</summary>
	public void Sweep()
	{
		TFile? file;
		lock (_lock)
		{
			if (_file is null) return;

			// One that has a place may not have come for this file yet: a template is opened after the rows are read.
			if (_users > 0 || worksheets().Any(other => other.Status == Status.Pending ||
			                                            (other.Status == Status.Running &&
			                                             !_served.Contains(other.Worksheet)))) return;
			(file, _file) = (_file, null);
		}

		file?.Dispose();
	}

	/// <summary>Gives the file back, for when no worksheet is at work.</summary>
	public void Release()
	{
		TFile? file;
		lock (_lock)
		{
			(file, _file) = (_file, null);
			_served.Clear();
		}

		file?.Dispose();
	}

	private void Leave(object worksheet)
	{
		lock (_lock)
		{
			_users--;
			_served.Add(worksheet);
		}

		(left ?? Sweep)();
	}
}

/// <summary>One worksheet's use of a <see cref="SourceGroup{TFile}" />; disposing it leaves the group.</summary>
internal sealed class SourceUse(Action leave) : IDisposable
{
	private Action? _leave = leave;

	/// <inheritdoc />
	public void Dispose()
	{
		Interlocked.Exchange(ref _leave, null)?.Invoke();
	}
}
