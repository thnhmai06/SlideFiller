/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Documents.Tests
 * File: SharedReadsTests.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using FluentAssertions;
using SlideFiller.Domain.Documents.Workbooks;
using SlideFiller.Infrastructure.Documents.Services;
using SlideFiller.Shared;
using Xunit;

namespace SlideFiller.Infrastructure.Documents.Tests.Integration;

/// <summary>Tests that all who need the same file use one reading of it.</summary>
public sealed class SharedReadsTests : IDisposable
{
	private readonly string _path = Path.Combine(Path.GetTempPath(), $"{Guid.NewGuid():N}.csv");
	private readonly ManualTime _time = new();

	/// <summary>Writes the file that is read.</summary>
	public SharedReadsTests()
	{
		File.WriteAllText(_path, "Name\nAn\n");
	}

	/// <inheritdoc />
	public void Dispose()
	{
		File.Delete(_path);
	}

	/// <summary>Verifies that everyone who opens a workbook at once or later gets the same instance.</summary>
	[Fact]
	public async Task OpenWorkbookAsync_SameFile_GivesOneInstance()
	{
		var service = new ExcelWorkbookService(_time);

		var opened = await Task.WhenAll(Enumerable.Range(0, 16).Select(_ => OpenAsync(service)));
		opened[0].Dispose();
		var later = await OpenAsync(service);

		opened.Append(later).Distinct().Should().ContainSingle();
		later.GetWorksheet(later.Worksheets.Single().Identifier)!.RowCount.Should().Be(2);
	}

	/// <summary>Verifies that a file that was saved again is read again, and the old instance stays as it was.</summary>
	[Fact]
	public async Task OpenWorkbookAsync_FileSavedAgain_ReadsItAgain()
	{
		var service = new ExcelWorkbookService(_time);
		var before = await OpenAsync(service);

		await File.WriteAllTextAsync(_path, "Name\nAn\nBinh\n", TestContext.Current.CancellationToken);
		var after = await OpenAsync(service);

		after.Worksheets.Single().RowCount.Should().Be(3);
		before.Worksheets.Single().RowCount.Should().Be(2);
	}

	/// <summary>Verifies that another separator is another reading of the same file.</summary>
	[Fact]
	public async Task OpenWorkbookAsync_OtherSeparator_IsNotShared()
	{
		var service = new ExcelWorkbookService(_time);

		var first = await OpenAsync(service);
		var second = await OpenAsync(service, ";");

		second.Should().NotBeSameAs(first);
	}

	/// <summary>Verifies that a file nobody asked for in a while is let go, counted from the last time.</summary>
	[Fact]
	public async Task OpenWorkbookAsync_NotAskedForInAWhile_IsLetGo()
	{
		var service = new ExcelWorkbookService(_time);
		var first = await OpenAsync(service);

		_time.Pass(SharedReads<string, string>.Kept * 0.9);
		(await OpenAsync(service)).Should().BeSameAs(first);
		_time.Pass(SharedReads<string, string>.Kept * 0.9);
		(await OpenAsync(service)).Should().BeSameAs(first);

		_time.Pass(SharedReads<string, string>.Kept);
		(await OpenAsync(service)).Should().NotBeSameAs(first);
	}

	/// <summary>Verifies that a problem is not remembered.</summary>
	[Fact]
	public async Task GetAsync_Problem_IsReadAgain()
	{
		var reads = new SharedReads<string, string>(_time);
		var ct = TestContext.Current.CancellationToken;

		var failed = await reads.GetAsync("a", _path, () => new WorkbookProblem.Locked(_path), ct);
		var read = await reads.GetAsync("a", _path, () => "content", ct);

		failed.TryGet(out _, out var problem).Should().BeFalse();
		problem.Should().BeOfType<WorkbookProblem.Locked>();
		read.Require().Should().Be("content");
	}

	/// <summary>Verifies that one who stops waiting does not take the reading from the others.</summary>
	[Fact]
	public async Task GetAsync_OneCancels_OthersStillGetIt()
	{
		var reads = new SharedReads<string, string>(_time);
		using var gate = new ManualResetEventSlim();
		using var leaving = new CancellationTokenSource();
		var ct = TestContext.Current.CancellationToken;
		Result<string> Read()
		{
			gate.Wait(ct);
			return "content";
		}

		var leaver = reads.GetAsync("a", _path, Read, leaving.Token);
		var other = reads.GetAsync("a", _path, () => "read twice", ct);
		await leaving.CancelAsync();
		await leaver.Invoking(task => task).Should().ThrowAsync<OperationCanceledException>();
		gate.Set();

		(await other).Require().Should().Be("content");
	}

	private async Task<Workbook> OpenAsync(ExcelWorkbookService service, string? separator = null)
	{
		return (await service.OpenWorkbookAsync(new WorkbookIdentifier(_path, null, separator),
			TestContext.Current.CancellationToken)).Require();
	}

	// Time that passes only when a test says so.
	private sealed class ManualTime : TimeProvider
	{
		private readonly List<ManualTimer> _timers = [];
		private TimeSpan _now;

		public override ITimer CreateTimer(TimerCallback callback, object? state, TimeSpan dueTime, TimeSpan period)
		{
			var timer = new ManualTimer(this, () => callback(state));
			timer.Change(dueTime, period);
			_timers.Add(timer);
			return timer;
		}

		public void Pass(TimeSpan time)
		{
			_now += time;
			foreach (var timer in _timers.Where(timer => timer.Due <= _now).ToList()) timer.Ring();
		}

		private sealed class ManualTimer(ManualTime time, Action ring) : ITimer
		{
			public TimeSpan? Due { get; private set; }

			public bool Change(TimeSpan dueTime, TimeSpan period)
			{
				Due = time._now + dueTime;
				return true;
			}

			public void Ring()
			{
				Due = null;
				ring();
			}

			public void Dispose()
			{
				Due = null;
			}

			public ValueTask DisposeAsync()
			{
				Dispose();
				return ValueTask.CompletedTask;
			}
		}
	}
}
