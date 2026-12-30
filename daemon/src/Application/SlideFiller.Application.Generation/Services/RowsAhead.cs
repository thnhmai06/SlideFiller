/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Generation
 * File: RowsAhead.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using SlideFiller.Domain.Generation.Jobs;

namespace SlideFiller.Application.Generation.Services;

// The rows whose pictures are got ready before their turn: each is told at work while some of it is, and waiting once
// all of it is done. Rows are told by their position among the chosen ones.
internal sealed class RowsAhead(int first, Action<int, RowStatus, RowStage> report, CancellationToken ct)
{
	private readonly Dictionary<int, (int Work, RowStage Stage)> _rows = [];
	private readonly Lock _lock = new();
	private int _turn = first - 1;
	private bool _isClosed;

	public void Begin(int row)
	{
		lock (_lock)
		{
			if (row <= _turn) return;
			var (work, stage) = _rows.GetValueOrDefault(row);
			_rows[row] = (work + 1, stage);
		}
	}

	public void Enter(int row, RowStage stage)
	{
		lock (_lock)
		{
			if (IsOver() || !_rows.TryGetValue(row, out var now) || now.Stage == stage) return;
			_rows[row] = (now.Work, stage);
			report(row, RowStatus.Processing, stage);
		}
	}

	public void End(int row)
	{
		lock (_lock)
		{
			// Work that a pause cut off is not done, so its row is not told as ready.
			if (IsOver() || !_rows.TryGetValue(row, out var now)) return;
			if (now.Work > 1)
			{
				_rows[row] = (now.Work - 1, now.Stage);
				return;
			}

			_rows.Remove(row);
			if (now.Stage != RowStage.None) report(row, RowStatus.Waiting, RowStage.None);
		}
	}

	// From now on the job itself tells of the row.
	public void Turn(int row)
	{
		lock (_lock)
		{
			_turn = row;
			_rows.Remove(row);
		}
	}

	public void Close()
	{
		lock (_lock) _isClosed = true;
	}

	private bool IsOver()
	{
		return _isClosed || ct.IsCancellationRequested;
	}
}
