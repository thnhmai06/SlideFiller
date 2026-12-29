/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Workflows.Tests
 * File: RowsAheadIntegrationTests.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Collections.Concurrent;
using FluentAssertions;
using Microsoft.Extensions.DependencyInjection;
using NSubstitute;
using SlideFiller.Application.Cloud.Ports;
using SlideFiller.Application.Generation.Messages;
using SlideFiller.Domain.Cloud;
using SlideFiller.Domain.Documents.Presentations;
using SlideFiller.Domain.Documents.Workbooks;
using SlideFiller.Domain.Generation.Jobs;
using SlideFiller.Domain.Generation.Recipes;
using SlideFiller.Domain.Images.Cropping;
using SlideFiller.Domain.Workflows.Control;
using Xunit;

namespace SlideFiller.Infrastructure.Workflows.Tests.Integration;

/// <summary>What a client is told of the rows whose pictures are got ready before their turn.</summary>
[Trait("Category", "Integration")]
public sealed class RowsAheadIntegrationTests : IDisposable
{
	private readonly JobFiles _files = new();

	// Held back until the test lets the picture of a row arrive.
	private readonly ConcurrentDictionary<string, TaskCompletionSource> _downloads = new();

	/// <inheritdoc />
	public void Dispose()
	{
		_files.Dispose();
	}

	/// <summary>A row is at work while its pictures are got, waits after it, and is at work again in its turn.</summary>
	[Fact]
	public async Task Run_PicturesAreGotAhead_RowsAheadAreProcessingThenWaitingThenAtTheirTurn()
	{
		await using var harness = Harness(4);
		Arrives(1);
		using var downloading = new ManualResetEventSlim();
		using var waiting = new ManualResetEventSlim();
		harness.Events.On = @event =>
		{
			if (Rows(harness).Where(row => row is { Stage: RowStage.Downloading, Row: > 1 }).DistinctBy(row => row.Row)
				    .Count() == 3) downloading.Set();
			if (Rows(harness).Where(row => row.Status == RowStatus.Waiting).DistinctBy(row => row.Row).Count() == 3)
				waiting.Set();
			if (@event is not RowProgressed { Status: RowStatus.Done, Row: 1 }) return;

			downloading.Wait(Timeout).Should().BeTrue("the pictures of the next three rows are being got");
			foreach (var row in new[] { 2, 3, 4 }) Arrives(row);
			waiting.Wait(Timeout).Should().BeTrue("the three rows are ready before their turn");
		};

		var workflow = await harness.StartAsync([_files.Plan(images: Pictures())]);
		await harness.IdleAsync();

		workflow.Status.Should().Be(Status.Complete, harness.ReadLog(workflow.Name));
		Told(harness, 2).Should().Equal(
			(RowStatus.Processing, RowStage.Downloading),
			(RowStatus.Processing, RowStage.CroppingImage),
			(RowStatus.Waiting, RowStage.None),
			(RowStatus.Processing, RowStage.None),
			(RowStatus.Done, RowStage.None));
		foreach (var row in new[] { 3, 4 })
		{
			Told(harness, row).Should().StartWith([(RowStatus.Processing, RowStage.Downloading), (RowStatus.Waiting, RowStage.None)]);
			Told(harness, row).Should().EndWith((RowStatus.Done, RowStage.None));
		}
	}

	/// <summary>A pause or a failure while rows are ahead does not tell them ready: clients forget them with the run.</summary>
	[Theory]
	[InlineData(true)]
	[InlineData(false)]
	public async Task Run_PausedOrFailedWhileRowsAreAhead_TellsNoMoreOfThem(bool pause)
	{
		await using var harness = Harness(4);
		Arrives(1);
		using var downloading = new ManualResetEventSlim();
		harness.Events.On = @event =>
		{
			if (Rows(harness).Where(row => row is { Stage: RowStage.Downloading, Row: > 1 }).DistinctBy(row => row.Row)
				    .Count() == 3) downloading.Set();
			if (@event is not RowProgressed { Status: RowStatus.Done, Row: 1 } done) return;

			downloading.Wait(Timeout).Should().BeTrue("the pictures of the next three rows are being got");
			harness.Events.On = null;
			if (!pause) throw new InvalidOperationException("The job fails here.");
			harness.Runtime.Pause([done.Run]).Should().Equal(Outcome.Accepted);
		};

		var workflow = await harness.StartAsync([_files.Plan(images: Pictures())]);
		await harness.IdleAsync();

		workflow.Status.Should().Be(pause ? Status.Paused : Status.Failed, harness.ReadLog(workflow.Name));
		foreach (var row in new[] { 2, 3, 4 })
			Told(harness, row).Should().Equal((RowStatus.Processing, RowStage.Downloading));
	}

	/// <summary>A row whose crop failed ahead is not told at work while the job is still at an earlier one.</summary>
	[Fact]
	public async Task Run_CropAheadFails_RowIsNoLongerProcessing()
	{
		var full = false;
		await using var harness = Harness(2, FaultyFiles.Into(files => files.Creating = path =>
		{
			if (Volatile.Read(ref full) && path.EndsWith(".png.tmp")) throw new IOException("The disk is full.");
		}));
		Arrives(1);
		using var downloading = new ManualResetEventSlim();
		using var over = new ManualResetEventSlim();
		harness.Events.On = @event =>
		{
			if (@event is RowProgressed { Row: 2, Stage: RowStage.Downloading }) downloading.Set();
			if (@event is RowProgressed { Row: 2, Status: RowStatus.Waiting }) over.Set();
			if (@event is not RowProgressed { Status: RowStatus.Done, Row: 1 }) return;

			downloading.Wait(Timeout).Should().BeTrue("the picture of the next row is being got");
			Volatile.Write(ref full, true);
			Arrives(2);
			over.Wait(Timeout).Should().BeTrue("nothing works on the row any more");
		};

		var workflow = await harness.StartAsync([_files.Plan(images: Pictures())]);
		await harness.IdleAsync();

		workflow.Status.Should().Be(Status.Failed, harness.ReadLog(workflow.Name));
		Told(harness, 2).Should().StartWith([
			(RowStatus.Processing, RowStage.Downloading), (RowStatus.Processing, RowStage.CroppingImage),
			(RowStatus.Waiting, RowStage.None)
		]);
	}

	private static readonly TimeSpan Timeout = TimeSpan.FromSeconds(20);

	private static IEnumerable<RowProgressed> Rows(WorkflowTestHarness harness)
	{
		return harness.Events.All.OfType<RowProgressed>();
	}

	// What was told of a row, leaving out the saves of its own slide.
	private static List<(RowStatus, RowStage)> Told(WorkflowTestHarness harness, int row)
	{
		return [.. Rows(harness).Where(e => e.Row == row && e.Stage != RowStage.SavingSlide)
			.Select(e => (e.Status, e.Stage))];
	}

	private static ImageInstruction[] Pictures()
	{
		return
		[
			new ImageInstruction(new HashSet<ShapeIdentifier> { new("Picture 7") }, [new ColumnIdentifier("Provider")],
				new ImageEditInstruction([new AnchorOption { Type = AnchorType.Image }]))
		];
	}

	private void Arrives(int row)
	{
		_downloads.GetOrAdd($"/{row}.png", _ => new TaskCompletionSource()).TrySetResult();
	}

	// Each row has a picture of its own on a server that is not there.
	private WorkflowTestHarness Harness(int rows, Action<IServiceCollection>? faults = null)
	{
		_files.Records(Enumerable.Range(1, rows).Select(row => $"http://example.com/{row}.png"));
		var picture = Path.Combine(_files.Root, "picture.png");
		using (var image = NetVips.Image.Black(64, 64, bands: 3)) image.WriteToFile(picture);
		var cloud = Substitute.For<ICloudClient>();
		cloud.InspectAsync(Arg.Any<Uri>(), Arg.Any<HttpClient?>(), Arg.Any<CancellationToken>())
			.Returns(call => new ContentInformation(call.ArgAt<Uri>(0), "image/png", null));
		cloud.DownloadToFileAsync(Arg.Any<Uri>(), Arg.Any<string>(), Arg.Any<long>(), Arg.Any<HttpClient?>(),
				Arg.Any<CancellationToken>(), Arg.Any<Func<uint>?>())
			.Returns(async call =>
			{
				await _downloads.GetOrAdd(call.ArgAt<Uri>(0).AbsolutePath, _ => new TaskCompletionSource()).Task
					.WaitAsync(call.ArgAt<CancellationToken>(4));
				File.Copy(picture, call.ArgAt<string>(1), true);
			});
		var clients = Substitute.For<IHttpClientFactory>();
		clients.CreateClient(Arg.Any<string>()).Returns(_ => new HttpClient());
		var harness = new WorkflowTestHarness(services =>
		{
			services.AddSingleton(cloud);
			services.AddSingleton(clients);
			faults?.Invoke(services);
		});
		harness.Events.Paced = false;
		return harness;
	}
}
