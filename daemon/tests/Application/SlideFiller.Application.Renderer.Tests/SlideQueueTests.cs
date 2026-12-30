/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Renderer.Tests
 * File: SlideQueueTests.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Collections.Concurrent;
using System.Globalization;
using FluentAssertions;
using Microsoft.Extensions.Time.Testing;
using SlideFiller.Application.Renderer.Models;
using SlideFiller.Application.Renderer.Ports;
using SlideFiller.Application.Renderer.Services;
using SlideFiller.Shared;
using Xunit;

namespace SlideFiller.Application.Renderer.Tests;

/// <summary>Tests of the order, the cancellation and the rest of the <see cref="SlideQueue" />.</summary>
public sealed class SlideQueueTests : IDisposable
{
	private readonly FakeTimeProvider _clock = new();
	private readonly FakeRenderer _renderer = new();
	private int _collections;
	private SlideQueue? _queue;

	private SlideQueue Queue => _queue ??= Create(1);

	/// <inheritdoc />
	public void Dispose()
	{
		_renderer.Release();
		_queue?.Dispose();
	}

	/// <summary>A stored picture is answered at once and the file stays closed.</summary>
	[Fact]
	public async Task Need_StoredPicture_AnsweredWithoutOpening()
	{
		_renderer.Stored[3] = "3.png";

		Queue.Need([3], false);

		(await NextAsync()).Should().Be(new SlideAnswer(3, "3.png"));
		_renderer.Opened.Should().Be(0);
	}

	/// <summary>Urgent slides go first, the newest of them before the older ones, each in the order given.</summary>
	[Fact]
	public async Task Need_FirstSlides_DrawnBeforeTheReserve()
	{
		_renderer.HoldOpen();
		Queue.Need([1, 2], false);
		Queue.Need([3, 4], true);
		Queue.Need([5, 6], true);

		_renderer.Release();

		(await DrawnAsync(6)).Should().Equal(5, 6, 3, 4, 1, 2);
	}

	/// <summary>Asking again for a waiting slide only moves it.</summary>
	[Fact]
	public async Task Need_WaitingSlide_ChangesItsPlace()
	{
		_renderer.HoldOpen();
		Queue.Need([1, 2, 3], false);
		Queue.Need([3], true);
		Queue.Need([1], false);

		_renderer.Release();

		(await DrawnAsync(3)).Should().Equal(3, 2, 1);
	}

	/// <summary>A slide dropped while the file opens is not drawn, and the file still opens for the others.</summary>
	[Fact]
	public async Task Drop_WhileTheFileOpens_OnlyTheOthersAreDrawn()
	{
		_renderer.HoldOpen();
		Queue.Need([1, 2], false);
		Queue.Drop([1]);

		_renderer.Release();

		(await DrawnAsync(1)).Should().Equal(2);
	}

	/// <summary>A slide dropped while it waits for its turn is not drawn.</summary>
	[Fact]
	public async Task Drop_WaitingForItsTurn_NotDrawn()
	{
		_renderer.HoldDraw();
		Queue.Need([1, 2, 3], false);
		await _renderer.DrawingAsync();
		Queue.Drop([2]);

		_renderer.Release();

		(await DrawnAsync(2)).Should().Equal(1, 3);
	}

	/// <summary>A slide being drawn is finished and answered.</summary>
	[Fact]
	public async Task Drop_SlideBeingDrawn_StillAnswered()
	{
		_renderer.HoldDraw();
		Queue.Need([1], false);
		await _renderer.DrawingAsync();

		Queue.Drop([1]);
		_renderer.Release();

		(await NextAsync()).Slide.Should().Be(1);
	}

	/// <summary>A dropped slide that is asked for again is drawn.</summary>
	[Fact]
	public async Task Need_DroppedSlide_DrawnAgain()
	{
		_renderer.HoldOpen();
		Queue.Need([1], false);
		Queue.Drop([1]);
		Queue.Need([1], false);

		_renderer.Release();

		(await NextAsync()).Slide.Should().Be(1);
	}

	/// <summary>Asking for a slide being drawn does not draw it twice.</summary>
	[Fact]
	public async Task Need_SlideBeingDrawn_DrawnOnce()
	{
		_renderer.HoldDraw();
		Queue.Need([1], false);
		await _renderer.DrawingAsync();
		Queue.Need([1], true);
		Queue.Need([2], false);

		_renderer.Release();

		(await DrawnAsync(2)).Should().Equal(1, 2);
	}

	/// <summary>A second presentation is opened for a second slide, and no more than the limit.</summary>
	[Fact]
	public async Task Need_MoreSlidesThanTheLimit_DrawsTheLimitAtOnce()
	{
		_queue = Create(2);
		_renderer.HoldDraw();

		Queue.Need([1, 2, 3], false);
		await _renderer.DrawingAsync();
		await _renderer.DrawingAsync();

		_renderer.Opened.Should().Be(2);
		_renderer.Release();
		(await DrawnAsync(3)).Should().BeEquivalentTo([1, 2, 3]);
		_renderer.Opened.Should().Be(2);
	}

	/// <summary>One slide never opens a second presentation.</summary>
	[Fact]
	public async Task Need_OneSlide_OpensOnce()
	{
		_queue = Create(2);

		Queue.Need([1], false);
		await NextAsync();

		_renderer.Opened.Should().Be(1);
	}

	/// <summary>A file that cannot be opened is one answer without a slide, and the end.</summary>
	[Fact]
	public async Task Need_FileCannotBeOpened_AnswersOnceAndEnds()
	{
		_renderer.Failure = new UnexpectedProblem("damaged");

		Queue.Need([1, 2], false);

		var answers = await Queue.Answers.ReadAllAsync(Ct).ToListAsync(Ct);
		answers.Should().Equal(new SlideAnswer(null, _renderer.Failure));
	}

	/// <summary>A slide that cannot be drawn says why, and the next one is drawn.</summary>
	[Fact]
	public async Task Need_SlideCannotBeDrawn_OthersStillDrawn()
	{
		Queue.Need([FakeRenderer.Broken, 1], false);

		(await NextAsync()).Picture.Problem.Should().NotBeNull();
		(await NextAsync()).Picture.Value.Should().Be("1.png");
	}

	/// <summary>The memory is given back once, thirty seconds after the last drawing.</summary>
	[Fact]
	public async Task Rest_ThirtySecondsAfterTheLastDrawing_CollectsOnce()
	{
		Queue.Need([1], false);
		await NextAsync();

		_clock.Advance(SlideQueue.Rest - TimeSpan.FromSeconds(1));
		_collections.Should().Be(0);
		_clock.Advance(TimeSpan.FromSeconds(1));
		_clock.Advance(SlideQueue.Rest);

		_collections.Should().Be(1);
	}

	/// <summary>A later drawing starts the thirty seconds again.</summary>
	[Fact]
	public async Task Rest_AnotherDrawing_StartsAgain()
	{
		Queue.Need([1], false);
		await NextAsync();
		_clock.Advance(SlideQueue.Rest - TimeSpan.FromSeconds(1));
		Queue.Need([2], false);
		await NextAsync();

		_clock.Advance(TimeSpan.FromSeconds(1));
		_collections.Should().Be(0);
		_clock.Advance(SlideQueue.Rest);

		_collections.Should().Be(1);
	}

	/// <summary>A stored slide asked for after the last drawing puts the collection off, and does not lose it.</summary>
	[Fact]
	public async Task Rest_StoredSlideAskedForSince_CollectsAfterItsQuietTime()
	{
		Queue.Need([1], false);
		await NextAsync();
		_renderer.Stored[2] = "2.png";
		_clock.Advance(SlideQueue.Rest - TimeSpan.FromSeconds(1));

		Queue.Need([2], false);
		_clock.Advance(SlideQueue.Rest - TimeSpan.FromSeconds(1));
		_collections.Should().Be(0);
		_clock.Advance(TimeSpan.FromSeconds(1));

		_collections.Should().Be(1);
	}

	/// <summary>Nothing is collected while another slide is still drawn.</summary>
	[Fact]
	public async Task Rest_WhileDrawing_NothingCollected()
	{
		_queue = Create(2);
		_renderer.HoldSlide = 2;
		Queue.Need([1, 2], false);
		await NextAsync();

		_clock.Advance(SlideQueue.Rest);

		_collections.Should().Be(0);
	}

	/// <summary>An exception nobody foresaw ends the answers with it, and nothing more is drawn.</summary>
	[Theory]
	[InlineData(true)]
	[InlineData(false)]
	public async Task Need_PortThrows_AnswersEndWithIt(bool whileOpening)
	{
		var thrown = new InvalidOperationException("unforeseen");
		if (whileOpening) _renderer.OpenThrows = thrown;
		else _renderer.DrawThrows = thrown;

		Queue.Need([1, 2], false);
		var read = async () => await Queue.Answers.ReadAllAsync(Ct).ToListAsync(Ct);

		(await read.Should().ThrowAsync<InvalidOperationException>()).Which.Should().BeSameAs(thrown);
		Queue.Need([3], true);
		_renderer.Draws.Should().Be(whileOpening ? 0 : 1);
	}

	/// <summary>Closing does not wait for the slide being drawn, and nothing is answered after it.</summary>
	[Fact]
	public async Task Dispose_WhileDrawing_EndsTheAnswers()
	{
		_renderer.HoldDraw();
		Queue.Need([1, 2], false);
		await _renderer.DrawingAsync();

		Queue.Dispose();

		(await Queue.Answers.ReadAllAsync(Ct).ToListAsync(Ct)).Should().BeEmpty();
	}

	private static CancellationToken Ct => TestContext.Current.CancellationToken;

	private SlideQueue Create(uint limit)
	{
		return new SlideQueue(_renderer, limit, _clock, () => _collections++);
	}

	private async Task<SlideAnswer> NextAsync()
	{
		return await Queue.Answers.ReadAsync(Ct);
	}

	private async Task<List<int>> DrawnAsync(int count)
	{
		var drawn = new List<int>();
		while (drawn.Count < count) drawn.Add((await NextAsync()).Slide!.Value);
		return drawn;
	}

	// Draws nothing: it can hold the opening or the drawing, and tells when a drawing has started.
	private sealed class FakeRenderer : ISlideRenderer
	{
		public const int Broken = 99;

		private readonly ManualResetEventSlim _draw = new(true);
		private readonly ManualResetEventSlim _open = new(true);
		private readonly SemaphoreSlim _started = new(0);
		private readonly ManualResetEventSlim _held = new();
		private int _draws;
		private int _opened;

		public ConcurrentDictionary<int, string> Stored { get; } = new();

		public Problem? Failure { get; set; }

		public int HoldSlide { get; set; }

		public Exception? OpenThrows { get; set; }

		public Exception? DrawThrows { get; set; }

		public int Draws => _draws;

		public int Opened => _opened;

		public string? Find(int slide)
		{
			return Stored.GetValueOrDefault(slide);
		}

		public Result<IOpenSlides> Open()
		{
			_open.Wait();
			if (OpenThrows is not null) throw OpenThrows;
			if (Failure is not null) return Failure;

			Interlocked.Increment(ref _opened);
			return new Slides(this);
		}

		public void HoldOpen()
		{
			_open.Reset();
		}

		public void HoldDraw()
		{
			_draw.Reset();
		}

		public void Release()
		{
			_open.Set();
			_draw.Set();
			_held.Set();
		}

		public Task DrawingAsync()
		{
			return _started.WaitAsync(Ct);
		}

		private sealed class Slides(FakeRenderer renderer) : IOpenSlides
		{
			public Result<string> Draw(int slide)
			{
				Interlocked.Increment(ref renderer._draws);
				if (renderer.DrawThrows is not null) throw renderer.DrawThrows;
				renderer._started.Release();
				renderer._draw.Wait();
				if (slide == renderer.HoldSlide) renderer._held.Wait();
				return slide == Broken
					? new UnexpectedProblem("broken")
					: string.Create(CultureInfo.InvariantCulture, $"{slide}.png");
			}

			public void Dispose()
			{
			}
		}
	}
}
