/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Renderer
 * File: SlideQueue.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Threading.Channels;
using SlideFiller.Application.Renderer.Models;
using SlideFiller.Application.Renderer.Ports;
using SlideFiller.Shared;

namespace SlideFiller.Application.Renderer.Services;

/// <summary>Draws the wanted slides of one presentation, the most urgent first.</summary>
public sealed class SlideQueue : IDisposable
{
	/// <summary>How long after the last drawing the memory is given back.</summary>
	public static readonly TimeSpan Rest = TimeSpan.FromSeconds(30);

	private readonly Channel<SlideAnswer> _answers = Channel.CreateUnbounded<SlideAnswer>();
	private readonly Action _collect;
	private readonly HashSet<int> _drawing = [];
	private readonly Lock _gate = new();
	private readonly Stack<IOpenSlides> _idle = [];
	private readonly uint _limit;
	private readonly ISlideRenderer _renderer;
	private readonly ITimer _rest;
	private readonly List<Waiting> _waiting = [];

	private bool _closed;
	private bool _drew;
	private int _open; // presentations that are open or being opened
	private int _opening;

	/// <summary>Creates the queue of one presentation.</summary>
	/// <param name="renderer">The presentation.</param>
	/// <param name="limit">How many slides are drawn at once, at least 1.</param>
	/// <param name="clock">The clock of the rest.</param>
	/// <param name="collect">Gives the memory back to the system.</param>
	public SlideQueue(ISlideRenderer renderer, uint limit, TimeProvider clock, Action collect)
	{
		_renderer = renderer;
		_limit = limit;
		_collect = collect;
		_rest = clock.CreateTimer(_ => Collect(), null, Timeout.InfiniteTimeSpan, Timeout.InfiniteTimeSpan);
	}

	/// <summary>
	///     The answers, in the order they are found. It ends when the queue is closed, and with the exception when the
	///     renderer threw one.
	/// </summary>
	public ChannelReader<SlideAnswer> Answers => _answers.Reader;

	/// <summary>Asks for the pictures of slides. A slide that waits already only changes its place.</summary>
	/// <param name="slides">The slides, from 1, the most urgent first.</param>
	/// <param name="first">Whether they go before all that wait, or after them.</param>
	public void Need(IEnumerable<int> slides, bool first)
	{
		lock (_gate)
		{
			if (_closed) return;
			_rest.Change(Timeout.InfiniteTimeSpan, Timeout.InfiniteTimeSpan);

			var place = 0;
			foreach (var slide in slides.Distinct())
			{
				if (_drawing.Contains(slide)) continue;

				var waiting = _waiting.Find(other => other.Slide == slide);
				if (waiting is not null)
				{
					_waiting.Remove(waiting);
				}
				else if (_renderer.Find(slide) is { } picture)
				{
					_answers.Writer.TryWrite(new SlideAnswer(slide, picture));
					continue;
				}
				else
				{
					waiting = new Waiting(slide);
					_ = GuardAsync(DrawAsync(waiting));
				}

				if (first) _waiting.Insert(place++, waiting);
				else _waiting.Add(waiting);
			}

			Dispatch();
			// Nothing may be left to draw: what was drawn before is still given back.
			StartRest();
		}
	}

	/// <summary>Cancels the slides that still wait. A slide being drawn is finished and answered.</summary>
	/// <param name="slides">The slides, from 1.</param>
	public void Drop(IEnumerable<int> slides)
	{
		lock (_gate)
		{
			var dropped = slides.ToHashSet();
			var cancelled = _waiting.FindAll(waiting => dropped.Contains(waiting.Slide));
			if (cancelled.Count == 0) return;

			_waiting.RemoveAll(cancelled.Contains);
			cancelled.ForEach(waiting => waiting.Cancel.Cancel());
			StartRest();
		}
	}

	/// <summary>Cancels all that waits and ends <see cref="Answers" />, without waiting for a slide being drawn.</summary>
	public void Dispose()
	{
		Close(null);
	}

	private void Close(Exception? error)
	{
		lock (_gate)
		{
			if (_closed) return;
			_closed = true;
			_rest.Dispose();
			_waiting.ForEach(waiting => waiting.Cancel.Cancel());
			_waiting.Clear();
			while (_idle.TryPop(out var slides)) slides.Dispose();
			_answers.Writer.Complete(error);
		}
	}

	// Nobody awaits the work, and what nobody foresaw must not leave the app waiting: it ends the answers with it.
	private async Task GuardAsync(Task work)
	{
		try
		{
			await work.ConfigureAwait(false);
		}
		catch (Exception ex)
		{
			Close(ex);
		}
	}

	// One wanted slide: it waits for its turn, which only its token takes away, and is then drawn to the end.
	private async Task DrawAsync(Waiting waiting)
	{
		IOpenSlides slides;
		try
		{
			slides = await waiting.Turn.Task.WaitAsync(waiting.Cancel.Token).ConfigureAwait(false);
		}
		catch (OperationCanceledException)
		{
			return;
		}

		var picture = slides.Draw(waiting.Slide);

		lock (_gate)
		{
			if (_closed) return;
			_drawing.Remove(waiting.Slide);
			_idle.Push(slides);
			_drew = true;
			Dispatch();
			StartRest();
			// Last: whoever reads the answer finds the rest started.
			_answers.Writer.TryWrite(new SlideAnswer(waiting.Slide, picture));
		}
	}

	// Gives the free presentations to the first slides, and opens one more for a slide that is left without.
	private void Dispatch()
	{
		while (_waiting.Count > 0 && _idle.TryPop(out var slides))
		{
			var waiting = _waiting[0];
			_waiting.RemoveAt(0);
			_drawing.Add(waiting.Slide);
			waiting.Turn.SetResult(slides);
		}

		while (_opening < _waiting.Count && _open < _limit)
		{
			_open++;
			_opening++;
			_ = GuardAsync(OpenAsync());
		}
	}

	private async Task OpenAsync()
	{
		var opened = await Task.Run(_renderer.Open).ConfigureAwait(false);

		lock (_gate)
		{
			_opening--;
			if (opened.TryGet(out var slides, out var problem))
			{
				if (_closed)
				{
					slides.Dispose();
					return;
				}

				_idle.Push(slides);
				Dispatch();
			}
			else
			{
				Fail(problem);
			}
		}
	}

	private void Fail(Problem problem)
	{
		if (_closed) return;
		_answers.Writer.TryWrite(new SlideAnswer(null, problem));
		Dispose();
	}

	private void StartRest()
	{
		if (_drew && _waiting.Count == 0 && _drawing.Count == 0) _rest.Change(Rest, Timeout.InfiniteTimeSpan);
	}

	// Under the lock, so that no slide starts to be drawn while the heap is compacted.
	private void Collect()
	{
		lock (_gate)
		{
			if (_closed || !_drew || _waiting.Count > 0 || _drawing.Count > 0) return;
			_drew = false;
			_collect();
		}
	}

	private sealed class Waiting(int slide)
	{
		public int Slide { get; } = slide;

		public CancellationTokenSource Cancel { get; } = new();

		public TaskCompletionSource<IOpenSlides> Turn { get; } =
			new(TaskCreationOptions.RunContinuationsAsynchronously);
	}
}
