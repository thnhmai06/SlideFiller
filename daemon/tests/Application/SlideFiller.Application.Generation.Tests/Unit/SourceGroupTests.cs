/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Generation.Tests
 * File: SourceGroupTests.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using FluentAssertions;
using SlideFiller.Application.Generation.Services;
using SlideFiller.Domain.Workflows.Control;
using SlideFiller.Shared;
using Xunit;

namespace SlideFiller.Application.Generation.Tests.Unit;

/// <summary>Tests how long <see cref="SourceGroup{TFile}" /> holds the file its worksheets read.</summary>
public sealed class SourceGroupTests
{
	private readonly List<File> _opened = [];
	private readonly Dictionary<object, Status> _worksheets = [];

	// A worksheet that reads the file and has not entered yet.
	private readonly object _other = new();

	private SourceGroup<File> Group()
	{
		return new SourceGroup<File>(Worksheets, _ =>
		{
			var file = new File();
			_opened.Add(file);
			return Task.FromResult<Result<File>>(file);
		});
	}

	private IEnumerable<(object, Status)> Worksheets()
	{
		return _worksheets.Select(worksheet => (worksheet.Key, worksheet.Value));
	}

	private static async Task<IDisposable> EnterAsync(SourceGroup<File> group, object? worksheet = null)
	{
		return (await group.EnterAsync(worksheet ?? new object(), TestContext.Current.CancellationToken)).Require();
	}

	/// <summary>The file stays open for a worksheet that is still waiting.</summary>
	[Fact]
	public async Task Leave_AnotherWaiting_KeepsTheFile()
	{
		var group = Group();
		_worksheets[_other] = Status.Pending;

		(await EnterAsync(group)).Dispose();

		_opened.Should().ContainSingle().Which.Disposals.Should().Be(0);
	}

	/// <summary>A worksheet that has a place but did not come for the file yet keeps it, one that is through does not.</summary>
	[Fact]
	public async Task Leave_OtherRunning_KeepsTheFileUntilItIsThrough()
	{
		var group = Group();
		var first = new object();
		_worksheets[first] = Status.Running;
		_worksheets[_other] = Status.Running;

		(await EnterAsync(group, first)).Dispose();
		_opened[0].Disposals.Should().Be(0);
		(await EnterAsync(group, _other)).Dispose();

		_opened.Should().OnlyContain(file => file.Disposals == 1);
	}

	/// <summary>A worksheet that left and runs again keeps the file until it is through again.</summary>
	[Fact]
	public async Task Leave_OtherRunsAgain_KeepsTheFileForIt()
	{
		var group = Group();
		var first = new object();
		_worksheets[first] = Status.Running;
		_worksheets[_other] = Status.Running;
		(await EnterAsync(group, first)).Dispose();

		group.Expect(first);
		(await EnterAsync(group, _other)).Dispose();

		_opened.Should().Contain(file => file.Disposals == 0);
	}

	/// <summary>The last worksheet releases the file.</summary>
	[Fact]
	public async Task Leave_LastOne_ReleasesTheFile()
	{
		var group = Group();

		(await EnterAsync(group)).Dispose();

		_opened.Should().ContainSingle().Which.Disposals.Should().Be(1);
	}

	/// <summary>Worksheets that leave at the same time release the file once.</summary>
	[Fact]
	public async Task Leave_TwoAtOnce_ReleasesExactlyOnce()
	{
		var group = Group();
		var first = await EnterAsync(group);
		var second = await EnterAsync(group);

		await Task.WhenAll(Task.Run(first.Dispose, TestContext.Current.CancellationToken),
			Task.Run(second.Dispose, TestContext.Current.CancellationToken));

		_opened.Should().HaveCount(2).And.OnlyContain(file => file.Disposals == 1);
	}

	/// <summary>A use that is disposed twice leaves once.</summary>
	[Fact]
	public async Task Leave_DisposedTwice_KeepsTheOtherUser()
	{
		var group = Group();
		var first = await EnterAsync(group);
		await EnterAsync(group);

		first.Dispose();
		first.Dispose();

		_opened[1].Disposals.Should().Be(0);
	}

	/// <summary>A worksheet that stopped waiting does not keep the file.</summary>
	[Fact]
	public async Task Sweep_NoneWaitingAnyMore_ReleasesTheFile()
	{
		var group = Group();
		_worksheets[_other] = Status.Pending;
		(await EnterAsync(group)).Dispose();

		_worksheets[_other] = Status.Paused;
		group.Sweep();

		_opened.Should().ContainSingle().Which.Disposals.Should().Be(1);
	}

	/// <summary>A group that holds no file does not ask about the worksheets.</summary>
	[Fact]
	public void Sweep_NoFile_DoesNotAskAboutTheWorksheets()
	{
		var asked = 0;
		var group = new SourceGroup<File>(() =>
		{
			asked++;
			return [];
		}, _ => Task.FromResult<Result<File>>(new File()));

		group.Sweep();

		asked.Should().Be(0);
	}

	/// <summary>A worksheet that enters takes the file as it is now, and the older one is given back.</summary>
	[Fact]
	public async Task Enter_OpenedAnew_SwapsTheHeldFile()
	{
		var group = Group();
		_worksheets[_other] = Status.Pending;
		(await EnterAsync(group)).Dispose();

		await EnterAsync(group);

		_opened.Select(file => file.Disposals).Should().Equal(1, 0);
	}

	/// <summary>A worksheet whose file could not be opened does not count as a user.</summary>
	/// <param name="isCancelled">Whether the opening is cancelled instead of refused.</param>
	[Theory]
	[InlineData(false)]
	[InlineData(true)]
	public async Task Enter_OpeningFails_HoldsNothing(bool isCancelled)
	{
		var file = new File();
		var isFailing = false;
		var group = new SourceGroup<File>(Worksheets, _ =>
		{
			if (!isFailing) return Task.FromResult<Result<File>>(file);
			if (isCancelled) throw new OperationCanceledException();
			return Task.FromResult<Result<File>>(new UnexpectedProblem("no"));
		});
		var first = await EnterAsync(group);
		isFailing = true;

		var enter = async () => (await group.EnterAsync(new object(), TestContext.Current.CancellationToken)).Require();
		await enter.Should().ThrowAsync<Exception>();
		first.Dispose();

		file.Disposals.Should().Be(1);
	}

	/// <summary>A run without a job at work holds no file, whoever still waits.</summary>
	[Fact]
	public async Task Release_WorksheetWaiting_ReleasesTheFile()
	{
		var group = Group();
		_worksheets[_other] = Status.Pending;
		(await EnterAsync(group)).Dispose();

		group.Release();
		group.Release();

		_opened.Should().ContainSingle().Which.Disposals.Should().Be(1);
	}

	private sealed class File : IDisposable
	{
		private int _disposals;

		public int Disposals => _disposals;

		public void Dispose()
		{
			Interlocked.Increment(ref _disposals);
		}
	}
}
