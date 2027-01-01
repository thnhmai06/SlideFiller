/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Generation
 * File: ImageCache.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Collections.Concurrent;
using System.Diagnostics;
using System.Net;
using Microsoft.Extensions.Logging;
using Polly;
using Polly.Retry;
using SlideFiller.Application.Cloud.Ports;
using SlideFiller.Application.Generation.Logic;
using SlideFiller.Application.Images.Ports;
using SlideFiller.Application.Logging.Ports;
using SlideFiller.Application.Settings.Ports;
using SlideFiller.Application.Storage.Ports;
using SlideFiller.Domain.Cloud;
using SlideFiller.Domain.Generation.Pictures;
using SlideFiller.Domain.Settings;
using SlideFiller.Shared;

namespace SlideFiller.Application.Generation.Services;

/// <summary>
///     One cache per run: dedupes inspections and downloads by the final resolved URI, validates each
///     download before caching, prefetches in the background, and is the single owner of the run's download folder.
///     What a server answered, a refusal too, is not asked again within the run. A link that gave no answer is asked again
///     for the next row that needs it, and while the network is gone the work waits for it (<see cref="NetworkWatch" />).
/// </summary>
/// <remarks>
///     <para>
///         Inspections are deduplicated by <c>source.GetLeftPart(UriPartial.Query)</c>; downloads are
///         deduplicated by <c>info.Uri.AbsoluteUri.HashText()</c> — the FINAL resolved URI. Two different
///         source URIs whose inspections land on the same final URI share one download and one file.
///     </para>
///     <para>
///         All shared work uses the cache's own <see cref="CancellationToken" />; per-caller cancellation
///         only cancels that caller's <see cref="Task.WaitAsync(CancellationToken)" /> and never poisons
///         the <see cref="SharedDownload{T}" /> for other callers.
///     </para>
/// </remarks>
internal sealed class ImageCache(
	IFileStore files,
	string folder,
	ICloudClient cloudClient,
	IImageLoader imageLoader,
	IHttpClientFactory httpClientFactory,
	ISettingProvider settingProvider,
	ILog log) : IDisposable
{
	private const int MaxParallelDownloads = 8;
	private readonly CancellationTokenSource _cts = new();
	private readonly SemaphoreSlim _downloadSlots = new(MaxParallelDownloads);
	private readonly ConcurrentDictionary<string, SharedDownload<Result<string>>> _downloads = new();

	private readonly ConcurrentDictionary<string, SharedDownload<Inspection>> _inspections = new();
	private readonly NetworkWatch _network = new(cloudClient, httpClientFactory, settingProvider, log);
	private bool _disposed;

	/// <summary>Completes when the network is gone; it already has while a wait for it is under way.</summary>
	public Task NetworkLost => _network.Lost;

	/// <summary>
	///     Cancels the cache's internal token. The folder stays on disk, so a paused run keeps its downloads;
	///     the run deletes it when it finishes (<see cref="ImageCacheFactory.DeleteFolder" />). Idempotent.
	/// </summary>
	public void Dispose()
	{
		if (_disposed) return;
		_disposed = true;

		try
		{
			_cts.Cancel();
		}
		catch (ObjectDisposedException)
		{
			// Already disposed — nothing to do.
		}

		// _downloadSlots / _cts are deliberately not disposed: fire-and-forget prefetches may still be unwinding
		// and would throw ObjectDisposedException on Release()/Token. Neither holds an OS handle here.
	}

	/// <summary>
	///     Returns the local file holding the image behind <paramref name="source" />, or the
	///     <see cref="PictureProblem" /> that says why there is none.
	/// </summary>
	/// <param name="source">The image source URI as it appears in the worksheet cell.</param>
	/// <param name="watch">
	///     Told what happens until the picture is there, one step at a time; <see langword="null" /> for work ahead.
	/// </param>
	/// <param name="ct">Token to cancel THIS caller's wait — does not cancel the shared work.</param>
	/// <param name="isAhead">Whether no row waits for the picture yet.</param>
	/// <exception cref="OperationCanceledException">Propagated when <paramref name="ct" /> is cancelled.</exception>
	public async Task<Result<string>> FetchAsync(Uri source, Action<DownloadStep>? watch, CancellationToken ct,
		bool isAhead = false)
	{
		// The shared work goes on after the wait of this caller was cancelled.
		var (result, forget) = await FetchOnceAsync(source,
			watch is null
				? null
				: step =>
				{
					if (!ct.IsCancellationRequested) watch(step);
				}, isAhead, ct).ConfigureAwait(false);
		// Without an answer there is nothing to remember: the next row that needs the link asks again.
		if (result.Problem is PictureProblem.LinkUnreachable { Status: null }) forget();
		return result;
	}

	private async Task<(Result<string> Result, Action Forget)> FetchOnceAsync(Uri source, Action<DownloadStep>? watch,
		bool isAhead, CancellationToken ct)
	{
		var key = Normalize(source);
		var (begun, ended) = (false, false);
		DownloadStep.Finished? before = null;
		var inspection = _inspections.GetOrAdd(
			key,
			_ => new SharedDownload<Inspection>(tell => Shared(() => InspectAsync(source, tell))));
		var lookedUpAhead = Watch(inspection);

		var inspected = await FollowAsync(inspection.Task, watch, ct).ConfigureAwait(false);
		if (inspected.Content is not { } info)
		{
			if (lookedUpAhead) watch?.Invoke(new DownloadStep.FailedAhead(inspected.Status));
			return (new PictureProblem.LinkUnreachable(null, inspected.Status),
				() => _inspections.TryRemove(KeyValuePair.Create(key, inspection)));
		}

		// Relaxed MIME filter: only reject known non-image types. Unknown / null / octet-stream still download —
		// validation after the download decides whether the bytes are usable.
		if (!IsAcceptableMime(info.MimeType)) return (new PictureProblem.NotAPicture(null), () => { });

		var target = info.Uri.AbsoluteUri.HashText();
		var download = _downloads.GetOrAdd(
			target,
			_ => new SharedDownload<Result<string>>(tell => Shared(() => DownloadAsync(source, info, target, tell))));
		var downloadedAhead = Watch(download);

		var result = await FollowAsync(download.Task, watch, ct).ConfigureAwait(false);
		// It was over before this caller came, or ended just as it did.
		if (downloadedAhead && result.Problem is PictureProblem.LinkUnreachable unreachable)
			watch?.Invoke(new DownloadStep.FailedAhead(unreachable.Status));
		else if (result.Problem is null && before is not null)
			watch?.Invoke(new DownloadStep.DoneAhead(before.Bytes, before.Time));
		else if (!ended && result.Problem is null) watch?.Invoke(new DownloadStep.Reused());
		return (result, () => _downloads.TryRemove(KeyValuePair.Create(target, download)));

		// Whether the work was all done before this row came, which is told in one line at the end.
		bool Watch<T>(SharedDownload<T> shared)
		{
			if (watch is null || !shared.HasNews) return false;
			if (!isAhead && shared.IsDoneUnseen)
			{
				shared.Watch(step => before = step as DownloadStep.Finished ?? before);
				return true;
			}

			if (!begun) watch(new DownloadStep.Started());
			begun = true;
			shared.Watch(step =>
			{
				ended |= step is DownloadStep.Finished or DownloadStep.Reused;
				watch(step);
			}, isAhead);
			return false;
		}
	}

	/// <summary>
	///     Starts a best-effort background fetch for <paramref name="source" />. Swallows every failure
	///     (including cancellation) and never produces an unobserved task exception. Safe to call repeatedly
	///     with the same source — the underlying cache is shared.
	/// </summary>
	/// <param name="source">The link to fetch.</param>
	/// <param name="watch">Told each step of the fetch, if someone follows it.</param>
	/// <returns>Ends when the fetch is over, whether it worked or not.</returns>
	public Task Prefetch(Uri source, Action<DownloadStep>? watch = null)
	{
		_network.Expect(source);
		return PrefetchAsync(source, watch);
	}

	#region Private helpers

	/// <summary>
	///     Strips the fragment and lowercases scheme/host so semantically equivalent URIs dedupe to the same
	///     inspection entry.
	/// </summary>
	private static string Normalize(Uri source)
	{
		return source.GetLeftPart(UriPartial.Query);
	}

	/// <summary>
	///     <see langword="true" /> when the MIME is unknown / null / octet-stream (download + validate), or
	///     already an <c>image/*</c>; <see langword="false" /> only when the MIME is known and clearly
	///     non-image (e.g. <c>text/html</c>).
	/// </summary>
	private static bool IsAcceptableMime(string? mime)
	{
		if (string.IsNullOrWhiteSpace(mime)) return true;
		if (mime.StartsWith("image/", StringComparison.OrdinalIgnoreCase)) return true;
		if (mime.Equals("application/octet-stream", StringComparison.OrdinalIgnoreCase)) return true;
		if (mime.Equals("binary/octet-stream", StringComparison.OrdinalIgnoreCase)) return true;
		return false;
	}

	/// <summary>
	///     Runs <paramref name="action" /> with the network retry setting: a failure that may pass is retried with
	///     exponential backoff and jitter. The last attempt's exception propagates.
	/// </summary>
	private static async Task<T> RetryAsync<T>(Setting.RetrySetting retry, Func<Task<T>> action,
		Action<DownloadStep> tell, CancellationToken ct)
	{
		if (retry.MaxRetries < 1) return await action().ConfigureAwait(false); // Polly needs at least one retry.

		var pipeline = new ResiliencePipelineBuilder()
			.AddRetry(new RetryStrategyOptions
			{
				MaxRetryAttempts = retry.MaxRetries,
				Delay = TimeSpan.FromSeconds(1),
				BackoffType = DelayBackoffType.Exponential,
				UseJitter = true,
				MaxDelay = TimeSpan.FromSeconds(retry.MaxRetryDelay),
				ShouldHandle = new PredicateBuilder()
					.Handle<Exception>(e => !ct.IsCancellationRequested && !IsPermanent(e)),
				OnRetry = args =>
				{
					tell(new DownloadStep.TryFailed(Status(args.Outcome.Exception)));
					tell(new DownloadStep.Retrying(args.AttemptNumber + 1, retry.MaxRetries, args.RetryDelay));
					return default;
				}
			})
			.Build();
		return await pipeline.ExecuteAsync(async _ => await action().ConfigureAwait(false), ct).ConfigureAwait(false);
	}

	/// <summary>
	///     Asks the network as often as the settings say. When nothing answers because the network is gone, it waits for
	///     it and starts to count again, so a picture is never given up for that.
	/// </summary>
	/// <param name="source">The link as written in its cell, which is asked while waiting.</param>
	/// <param name="action">The request, made with a client of its own for each round of tries.</param>
	/// <param name="tell">Told of each try that failed and of the wait before the next one.</param>
	private async Task<T> ReachAsync<T>(Uri source, Func<HttpClient, Task<T>> action, Action<DownloadStep> tell)
	{
		while (true)
		{
			var outages = _network.Outages;
			using var httpClient = httpClientFactory.CreateHttpClientWithSetting(settingProvider);
			try
			{
				return await RetryAsync(settingProvider.Current.Network.Retry, () => action(httpClient), tell, _cts.Token)
					.ConfigureAwait(false);
			}
			catch (Exception ex) when (!_cts.IsCancellationRequested && IsSilence(ex))
			{
				if (!await _network.WaitAsync(source, outages, _cts.Token).ConfigureAwait(false)) throw;
			}
		}
	}

	// No answer at all, as opposed to a refusal.
	private static bool IsSilence(Exception exception)
	{
		return exception is HttpRequestException { StatusCode: null } or TimeoutException or OperationCanceledException
			or IOException;
	}

	/// <summary>Waits for shared work, and tells when it stands still because the network is gone.</summary>
	private async Task<T> FollowAsync<T>(Task<T> work, Action<DownloadStep>? watch, CancellationToken ct)
	{
		while (watch is not null && !work.IsCompleted)
		{
			await Task.WhenAny(work, _network.Lost).WaitAsync(ct).ConfigureAwait(false);
			if (work.IsCompleted) break;

			watch(new DownloadStep.NetworkLost());
			await Task.WhenAny(work, _network.Back).WaitAsync(ct).ConfigureAwait(false);
			watch(new DownloadStep.NetworkBack());
		}

		return await work.WaitAsync(ct).ConfigureAwait(false);
	}

	/// <summary>
	///     Whether asking again cannot help: the server refuses the request, or the redirects never ended. A timeout
	///     (408) and a rate limit (429) may pass.
	/// </summary>
	private static bool IsPermanent(Exception exception)
	{
		return exception is ProblemException
			or HttpRequestException { StatusCode: >= (HttpStatusCode)300 and < (HttpStatusCode)500
				and not (HttpStatusCode.RequestTimeout or HttpStatusCode.TooManyRequests) };
	}

	/// <summary>
	///     Starts work that every caller shares outside the async context of the first one, so what it logs carries
	///     no worksheet or row scope: it belongs to the run.
	/// </summary>
	private static Task<T> Shared<T>(Func<Task<T>> work)
	{
		using (ExecutionContext.SuppressFlow())
		{
			return Task.Run(work);
		}
	}

	private async Task<Inspection> InspectAsync(Uri source, Action<DownloadStep> tell)
	{
		try
		{
			var content = await ReachAsync(source, client => cloudClient.InspectAsync(source, client, _cts.Token),
				tell).ConfigureAwait(false);
			return new Inspection(content, null);
		}
		catch (OperationCanceledException) when (_cts.IsCancellationRequested)
		{
			throw;
		}
		catch (Exception ex)
		{
			log.Write(LogLevel.Debug, $"A link could not be looked up: {ex.GetType().Name}.");
			return new Inspection(null, Status(ex));
		}
	}

	/// <summary>
	///     Downloads the resource once into a sibling <c>.tmp</c>, validates it via
	///     <see cref="IImageLoader.TryGetMetadata" />, then moves it onto the final path.
	///     A previously cached final file is returned as-is (resume path). A leftover <c>.tmp</c> is never
	///     treated as a hit — it is overwritten on the next attempt. Any failure cleans up the tmp and
	///     returns its problem so the shared work records the failure for the rest of the run.
	/// </summary>
	private async Task<Result<string>> DownloadAsync(
		Uri source, ContentInformation information, string target, Action<DownloadStep> tell)
	{
		var final = Path.Combine(folder, target);
		if (files.FileExists(final)) return Reuse();

		await _downloadSlots.WaitAsync(_cts.Token).ConfigureAwait(false);
		try
		{
			// A previous caller may have completed while we waited.
			if (files.FileExists(final)) return Reuse();

			files.CreateDirectory(folder);
			var tmp = final + ".tmp";
			var begun = Stopwatch.GetTimestamp();

			var maxBytes = (long)settingProvider.Current.Network.MaxDownloadBytes;
			var rejected = false;
			try
			{
				await ReachAsync(
					source,
					async client =>
					{
						try
						{
							await cloudClient
								.DownloadToFileAsync(information.Uri, tmp, maxBytes, client, _cts.Token,
									() => settingProvider.Current.Network.MaxBytesPerSecond)
								.ConfigureAwait(false);
							return tmp;
						}
						catch (InvalidDataException)
						{
							rejected = true;
							return tmp;
						}
					}, tell).ConfigureAwait(false);
			}
			catch (OperationCanceledException) when (_cts.IsCancellationRequested)
			{
				TryDelete(tmp);
				throw;
			}
			catch (ProblemException)
			{
				// Not kept, so that the next one asking tries again.
				TryDelete(tmp);
				_downloads.TryRemove(target, out _);
				throw;
			}
			catch (Exception ex)
			{
				TryDelete(tmp);
				// A resolved address can carry a temporary token, so only its server is told.
				log.Write(LogLevel.Debug, $"A download failed: {ex.GetType().Name}.");
				return new PictureProblem.LinkUnreachable(null, Status(ex));
			}

			if (rejected)
			{
				TryDelete(tmp);
				return new PictureProblem.TooLarge(null);
			}

			// Validate the bytes are a real image BEFORE promoting to the final path.
			try
			{
				if (!imageLoader.TryGetMetadata(tmp, out _))
				{
					TryDelete(tmp);
					return new PictureProblem.NotAPicture(null);
				}
			}
			catch (Exception ex) when (IImageLoader.IsBroken(ex))
			{
				TryDelete(tmp);
				log.Write(LogLevel.Debug, $"The image library does not work: {ex.GetType().Name}.");
				return new PictureProblem.ProcessingFailed(null);
			}

			long size;
			using (var file = files.OpenRead(tmp)) size = file.Length;
			files.MoveFile(tmp, final, true);
			tell(new DownloadStep.Finished(size, Stopwatch.GetElapsedTime(begun)));
			_network.Answered(information.Uri);
			return final;
		}
		catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
		{
			// The folder of the cache, not the link. Not kept either: the next one asking tries again.
			_downloads.TryRemove(target, out _);
			log.Write(LogLevel.Debug, "The cache cannot be written.", ex);
			throw new ProblemException(DiskFullProblem.Caused(ex)
				? new DiskFullProblem(folder)
				: new NotWritableProblem(folder));
		}
		finally
		{
			_downloadSlots.Release();
		}

		Result<string> Reuse()
		{
			tell(new DownloadStep.Reused());
			return final;
		}
	}

	private async Task PrefetchAsync(Uri source, Action<DownloadStep>? watch)
	{
		try
		{
			// Its failure is kept for the row it was fetched for.
			await FetchOnceAsync(source, watch, true, _cts.Token).ConfigureAwait(false);
		}
		catch (Exception ex)
		{
			log.Write(LogLevel.Debug, $"Fetching ahead failed: {ex.GetType().Name}.");
		}
	}

	private void TryDelete(string path)
	{
		try
		{
			if (files.FileExists(path)) files.DeleteFile(path);
		}
		catch (IOException)
		{
			// best-effort
		}
		catch (UnauthorizedAccessException)
		{
			// best-effort
		}
	}

	private static int? Status(Exception? exception)
	{
		return (int?)(exception as HttpRequestException)?.StatusCode;
	}

	/// <summary>What is known about a link: its content, or the status it was refused with, if any.</summary>
	private readonly record struct Inspection(ContentInformation? Content, int? Status);

	#endregion
}

/// <summary>
///     Builds <see cref="ImageCache" /> instances scoped to a run's cache folder.
/// </summary>
internal sealed class ImageCacheFactory(
	IFileStore files,
	ICloudClient cloudClient,
	IImageLoader imageLoader,
	IHttpClientFactory httpClientFactory,
	ISettingProvider settingProvider,
	IWorkspace workspace)
{
	/// <summary>Creates a new cache in the folder of the run under <see cref="IWorkspace.CacheRoot" />.</summary>
	/// <param name="run">The run the cache serves.</param>
	/// <param name="log">The log of the run; the cache is shared by its worksheets, so it writes at run level.</param>
	public ImageCache Create(string run, ILog log)
	{
		var folder = Path.Combine(workspace.CacheRoot, Naming.FolderName(run));
		return new ImageCache(
			files,
			folder,
			cloudClient,
			imageLoader,
			httpClientFactory,
			settingProvider,
			log);
	}

	/// <summary>Deletes the downloads of a run that has finished, best-effort.</summary>
	/// <param name="run">The finished run.</param>
	/// <param name="log">The log of the run, told when the folder cannot be removed.</param>
	public void DeleteFolder(string run, ILog log)
	{
		var folder = Path.Combine(workspace.CacheRoot, Naming.FolderName(run));
		try
		{
			if (files.DirectoryExists(folder)) files.DeleteDirectory(folder, true);
		}
		catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
		{
			log.Write(LogLevel.Warning, $"Failed to remove image cache folder '{folder}'.", ex);
		}
	}
}