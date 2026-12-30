/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Documents.Tests
 * File: SourceFilesTests.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using FluentAssertions;
using SlideFiller.Domain.Documents.Presentations;
using SlideFiller.Domain.Documents.Workbooks;
using SlideFiller.Infrastructure.Documents.Services;
using SlideFiller.Shared;
using Xunit;

namespace SlideFiller.Infrastructure.Documents.Tests.Integration;

/// <summary>Tests that a file is loaded once for all who use it at the same time, and released with the last use.</summary>
public sealed class SourceFilesTests : IDisposable
{
	private readonly SourceFiles _files = new();
	private readonly string _path = Path.Combine(Path.GetTempPath(), $"{Guid.NewGuid():N}.csv");
	private int _loads;

	/// <summary>Writes the file that is read.</summary>
	public SourceFilesTests()
	{
		File.WriteAllText(_path, "Name\nAn\n");
	}

	private static CancellationToken Ct => TestContext.Current.CancellationToken;

	/// <inheritdoc />
	public void Dispose()
	{
		File.Delete(_path);
	}

	/// <summary>Verifies that uses at the same time load the file once, and only the last one releases it.</summary>
	[Fact]
	public async Task OpenAsync_UsedAtOnce_LoadsOnceAndReleasesWithTheLastUse()
	{
		var uses = await Task.WhenAll(Enumerable.Range(0, 16).Select(_ => OpenAsync()));
		var content = uses[0].File;

		_loads.Should().Be(1);
		uses.Should().OnlyContain(use => use.File == content);
		foreach (var use in uses[1..]) use.Dispose();
		content.Releases.Should().Be(0);
		uses[0].Dispose();
		content.Releases.Should().Be(1);
	}

	/// <summary>Verifies that uses that overlap in a chain keep the file, as the requests of the previews do.</summary>
	[Fact]
	public async Task OpenAsync_EachBeforeTheOneBeforeEnds_LoadsOnce()
	{
		var use = await OpenAsync();
		for (var i = 0; i < 5; i++)
		{
			var next = await OpenAsync();
			use.Dispose();
			use = next;
		}

		use.Dispose();
		_loads.Should().Be(1);
	}

	/// <summary>Verifies that nothing is kept for a use that comes after the last one ended.</summary>
	[Fact]
	public async Task OpenAsync_AfterTheLastUse_LoadsAgain()
	{
		(await OpenAsync()).Dispose();
		(await OpenAsync()).Dispose();

		_loads.Should().Be(2);
	}

	/// <summary>Verifies that ending one use twice does not take the file from another.</summary>
	[Fact]
	public async Task Dispose_Twice_EndsOneUse()
	{
		var twice = await OpenAsync();
		using var other = await OpenAsync();

		twice.Dispose();
		twice.Dispose();

		other.File.Releases.Should().Be(0);
	}

	/// <summary>Verifies that a file that was saved again is loaded again, while the old one stays for those who have it.</summary>
	[Fact]
	public async Task OpenAsync_FileSavedAgain_LoadsItBesideTheOldOne()
	{
		using var before = await OpenAsync();
		await File.WriteAllTextAsync(_path, "Name\nAn\nBinh\n", Ct);

		using var after = await OpenAsync();
		before.Dispose();
		using var later = await OpenAsync();

		after.File.Should().NotBeSameAs(before.File);
		before.File.Releases.Should().Be(1);
		later.File.Should().BeSameAs(after.File);
		_loads.Should().Be(2);
	}

	/// <summary>Verifies that a problem goes to who asked and is not remembered.</summary>
	[Fact]
	public async Task OpenAsync_Problem_IsLoadedAgain()
	{
		var failed = await _files.OpenAsync<Content>("a", _path, () => new WorkbookProblem.Locked(_path), Ct);
		using var use = await OpenAsync();

		failed.Problem.Should().BeOfType<WorkbookProblem.Locked>();
		_loads.Should().Be(1);
	}

	/// <summary>Verifies that a loading that throws is not remembered either.</summary>
	[Fact]
	public async Task OpenAsync_LoadingThrows_IsLoadedAgain()
	{
		var opening = () => _files.OpenAsync<Content>("a", _path, () => throw new InvalidOperationException(), Ct);
		await opening.Should().ThrowAsync<InvalidOperationException>();

		using var use = await OpenAsync();

		_loads.Should().Be(1);
	}

	/// <summary>Verifies that one who stops waiting does not take the file from the others.</summary>
	[Fact]
	public async Task OpenAsync_OneCancels_OthersStillGetIt()
	{
		using var gate = new ManualResetEventSlim();
		using var leaving = new CancellationTokenSource();

		var leaver = OpenAsync(gate, leaving.Token);
		var other = OpenAsync();
		await leaving.CancelAsync();
		await leaver.Invoking(task => task).Should().ThrowAsync<OperationCanceledException>();
		gate.Set();

		using var use = await other;
		use.File.Releases.Should().Be(0);
		_loads.Should().Be(1);
	}

	/// <summary>Verifies that a file that came after all had stopped waiting is released.</summary>
	[Fact]
	public async Task OpenAsync_AllCancel_ReleasesTheFileWhenItComes()
	{
		using var gate = new ManualResetEventSlim();
		using var leaving = new CancellationTokenSource();
		var content = new Content();
		var opening = _files.OpenAsync<Content>("a", _path, () =>
		{
			gate.Wait(Ct);
			return content;
		}, leaving.Token);
		await leaving.CancelAsync();
		await opening.Invoking(task => task).Should().ThrowAsync<OperationCanceledException>();

		gate.Set();

		await content.Released.WaitAsync(Ct);
	}

	/// <summary>Verifies that another separator is another reading of the same file.</summary>
	[Fact]
	public async Task OpenWorkbookAsync_OtherSeparator_IsNotShared()
	{
		var service = new ExcelWorkbookService(_files);
		using var comma = (await service.OpenWorkbookAsync(new WorkbookIdentifier(_path, null, "a"), Ct)).Require();
		using var other = (await service.OpenWorkbookAsync(new WorkbookIdentifier(_path, null, "m"), Ct)).Require();

		other.Worksheets.Single().Should().NotBeSameAs(comma.Worksheets.Single());
	}

	/// <summary>Verifies that a workbook is shared while it is open, and closing one leaves the other usable.</summary>
	[Fact]
	public async Task OpenWorkbookAsync_OpenTwice_SharesTheSheets()
	{
		var service = new ExcelWorkbookService(_files);
		var first = (await service.OpenWorkbookAsync(new WorkbookIdentifier(_path), Ct)).Require();
		using var second = (await service.OpenWorkbookAsync(new WorkbookIdentifier(_path), Ct)).Require();

		second.Worksheets.Single().Should().BeSameAs(first.Worksheets.Single());
		first.Dispose();
		second.Worksheets.Single().RowCount.Should().Be(2);
	}

	/// <summary>Verifies that a presentation that is open keeps its file for the next one, and that both can be read.</summary>
	[Fact]
	public async Task OpenPresentationReadOnlyAsync_WhileOpen_SharesTheFile()
	{
		var identifier = new PresentationIdentifier(Path.GetFullPath(Path.Combine("fixtures", "data", "Template.pptx")));
		var service = new OpenXmlPresentationService(new MustacheEngine(), _files);

		using var first = (await service.OpenPresentationReadOnlyAsync(identifier, Ct)).Require();
		using var used = (await TemplateFile.OpenAsync(_files, identifier, Ct)).Require();
		using var second = (await service.OpenPresentationReadOnlyAsync(identifier, Ct)).Require();
		first.Dispose();
		using var again = (await TemplateFile.OpenAsync(_files, identifier, Ct)).Require();

		again.File.Should().BeSameAs(used.File);
		second.SlideCount.Should().BePositive();
	}

	private async Task<Use<Content>> OpenAsync(ManualResetEventSlim? gate = null, CancellationToken? ct = null)
	{
		return (await _files.OpenAsync<Content>("a", _path, () =>
		{
			gate?.Wait(Ct);
			Interlocked.Increment(ref _loads);
			return new Content();
		}, ct ?? Ct)).Require();
	}

	private sealed class Content : IDisposable
	{
		private readonly TaskCompletionSource _released = new();
		private int _releases;

		public int Releases => _releases;
		public Task Released => _released.Task;

		public void Dispose()
		{
			Interlocked.Increment(ref _releases);
			_released.TrySetResult();
		}
	}
}
