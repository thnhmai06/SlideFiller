/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Cloud
 * File: CloudClient.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Collections.Immutable;
using Microsoft.Extensions.Logging;
using SlideFiller.Application.Cloud.Ports;
using SlideFiller.Application.Storage.Ports;
using SlideFiller.Domain.Cloud;

using SlideFiller.Shared;

namespace SlideFiller.Application.Cloud.Services;

/// <summary>
///     HTTP client facade that follows redirects, resolves cloud provider sharing links,
///     inspects resource metadata, and downloads files.
///     All methods accept an optional <see cref="HttpClient" />; a new auto-redirect instance is
///     created automatically when <see langword="null" /> is supplied.
/// </summary>
internal sealed class CloudClient(
	IEnumerable<CloudResolver> resolvers,
	IFileStore files,
	BandwidthLimiter limiter,
	ILogger<CloudClient>? logger = null) : ICloudClient
{
	private readonly ImmutableArray<CloudResolver> _resolvers = [.. resolvers];

	/// <inheritdoc />
	/// <remarks>
	///     A link that a <see cref="CloudResolver" /> can turn into the address of the download is not opened itself:
	///     Google Drive refuses the page that shows a file (429) after some hundred of them, and still gives the files.
	///     Any other link is opened, and resolved when its redirects lead to such a provider. What is returned
	///     describes the download, not the page that shares it.
	/// </remarks>
	public async Task<ContentInformation> InspectAsync(
		Uri uri,
		HttpClient? httpClient = null,
		CancellationToken cancellationToken = default)
	{
		var ownsClient = httpClient is null;
		httpClient ??= DefaultClient();
		try
		{
			logger?.LogDebug("HTTP inspect start | Host: {Host}", uri.Host);

			if (await ResolveAsync(uri, httpClient, cancellationToken).ConfigureAwait(false) is { } direct)
				return await CollectContentInformation(direct, httpClient, cancellationToken).ConfigureAwait(false);

			var info = await CollectContentInformation(uri, httpClient, cancellationToken).ConfigureAwait(false);
			return info.Uri != uri
			       && await ResolveAsync(info.Uri, httpClient, cancellationToken).ConfigureAwait(false) is { } resolved
				? await CollectContentInformation(resolved, httpClient, cancellationToken).ConfigureAwait(false)
				: info;
		}
		finally
		{
			if (ownsClient) httpClient.Dispose();
		}
	}

	/// <inheritdoc />
	/// <remarks>
	///     The body is copied from the network stream to the file with a fixed-size buffer, so memory
	///     usage does not grow with the resource size. The caller is responsible for ensuring the
	///     directory exists.
	/// </remarks>
	public async Task DownloadToFileAsync(
		Uri uri,
		string savePath,
		long maxBytes,
		HttpClient? httpClient = null,
		CancellationToken cancellationToken = default,
		Func<uint>? bytesPerSecond = null)
	{
		savePath = Path.GetFullPath(savePath);
		var ownsClient = httpClient is null;
		httpClient ??= DefaultClient();
		try
		{
			logger?.LogDebug("Download start (streamed) | Path: {Path}", savePath);

			using var response = await httpClient
				.GetAsync(uri, HttpCompletionOption.ResponseHeadersRead, cancellationToken)
				.ConfigureAwait(false);
			response.EnsureSuccessStatusCode();

			if (maxBytes > 0 && response.Content.Headers.ContentLength > maxBytes)
				throw new InvalidDataException($"Download exceeds the {maxBytes} byte limit: {uri}");

			try
			{
				await using var source = await response.Content
					.ReadAsStreamAsync(cancellationToken)
					.ConfigureAwait(false);
				await using var target = await OnDisk(savePath, () => Task.FromResult(files.CreateFile(savePath)))
					.ConfigureAwait(false);

				var buffer = new byte[81920];
				long total = 0;
				int read;
				while (true)
				{
					// The limit is read again for every chunk, so a change reaches downloads already running. A chunk
					// is never larger than the limit, so a small limit still moves.
					var limit = bytesPerSecond?.Invoke() ?? 0;
					var size = limit > 0 ? (int)Math.Min(buffer.Length, limit) : buffer.Length;
					read = await ReadAsync(source, buffer.AsMemory(0, size), httpClient.Timeout, cancellationToken)
						.ConfigureAwait(false);
					if (read <= 0) break;

					// Waiting is outside ReadAsync, so pacing never counts as a silent server.
					await limiter.WaitAsync(read, limit, cancellationToken).ConfigureAwait(false);
					total += read;
					if (maxBytes > 0 && total > maxBytes)
						throw new InvalidDataException($"Download exceeds the {maxBytes} byte limit: {uri}");

					var count = read;
					await OnDisk(savePath, async () =>
					{
						await target.WriteAsync(buffer.AsMemory(0, count), cancellationToken).ConfigureAwait(false);
						return count;
					}).ConfigureAwait(false);
				}

				await OnDisk(savePath, async () =>
				{
					await target.FlushAsync(cancellationToken).ConfigureAwait(false);
					return 0;
				}).ConfigureAwait(false);
			}
			catch
			{
				TryDelete(files, savePath);
				throw;
			}

			logger?.LogDebug("Download completed (streamed) | Path: {Path}", savePath);
		}
		finally
		{
			if (ownsClient) httpClient.Dispose();
		}
	}

	#region Private helpers

	// A disk that cannot be written is no fault of the server, so it must not pass for one.
	private async Task<T> OnDisk<T>(string path, Func<Task<T>> write)
	{
		try
		{
			return await write().ConfigureAwait(false);
		}
		catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
		{
			logger?.LogDebug(ex, "A picture cannot be written to disk");
			throw new ProblemException(DiskFullProblem.Caused(ex)
				? new DiskFullProblem(path)
				: new NotWritableProblem(path));
		}
	}

	/// <summary>
	///     Reads the next part of a body. <see cref="HttpClient.Timeout" /> stops counting once the headers are in, so
	///     the same limit is applied here to the wait for each part.
	/// </summary>
	private static async ValueTask<int> ReadAsync(
		Stream source, Memory<byte> buffer, TimeSpan timeout, CancellationToken cancellationToken)
	{
		using var limit = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
		limit.CancelAfter(timeout);
		try
		{
			return await source.ReadAsync(buffer, limit.Token).ConfigureAwait(false);
		}
		catch (OperationCanceledException ex) when (!cancellationToken.IsCancellationRequested)
		{
			throw new TimeoutException($"The server sent no data for {timeout.TotalSeconds} seconds.", ex);
		}
	}

	/// <summary>
	///     Sends a HEAD request to <paramref name="uri" />, falling back to a header-only GET when the
	///     HEAD fails for any reason, and returns a <see cref="ContentInformation" /> with the final URI,
	///     content-type, and content-length.
	/// </summary>
	private static async Task<ContentInformation> CollectContentInformation(
		Uri uri,
		HttpClient httpClient,
		CancellationToken cancellationToken)
	{
		// Many servers reject HEAD (403/404/405/501) or drop the connection, so any failed HEAD falls back to a GET
		// that reads only the response headers.
		var response = await TryHeadAsync(httpClient, uri, cancellationToken).ConfigureAwait(false);
		if (response is null || !response.IsSuccessStatusCode)
		{
			response?.Dispose();
			response = await httpClient.GetAsync(uri, HttpCompletionOption.ResponseHeadersRead, cancellationToken)
				.ConfigureAwait(false);
		}

		using (response)
		{
			response.EnsureSuccessStatusCode();

			var finalUri = response.RequestMessage?.RequestUri ?? uri;
			var mimeType = response.Content.Headers.ContentType?.MediaType;
			var rawLength = response.Content.Headers.ContentLength;
			var length = rawLength is > 0 ? (uint)rawLength.Value : (uint?)null;
			return new ContentInformation(finalUri, mimeType, length);
		}
	}

	/// <summary>
	///     Sends a HEAD request. Returns <see langword="null" />
	///     for any transport failure; a cancellation requested through
	///     <paramref name="cancellationToken" /> is rethrown instead of being swallowed.
	/// </summary>
	private static async Task<HttpResponseMessage?> TryHeadAsync(
		HttpClient httpClient,
		Uri uri,
		CancellationToken cancellationToken)
	{
		using var request = new HttpRequestMessage(HttpMethod.Head, uri);
		try
		{
			return await httpClient
				.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, cancellationToken)
				.ConfigureAwait(false);
		}
		catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
		{
			throw;
		}
		catch
		{
			// Includes HttpClient timeouts, which surface as TaskCanceledException while the token is not cancelled.
			return null;
		}
	}

	/// <summary>
	///     Deletes <paramref name="path" /> on a best-effort basis, ignoring missing-file and access
	///     errors so that the original failure keeps propagating.
	/// </summary>
	private static void TryDelete(IFileStore files, string path)
	{
		try
		{
			files.DeleteFile(path);
		}
		catch (IOException)
		{
			// Best effort: the original exception is more useful to the caller.
		}
		catch (UnauthorizedAccessException)
		{
			// Best effort: the original exception is more useful to the caller.
		}
	}

	/// <summary>Gives the address of the download behind a link, or nothing when no provider knows it.</summary>
	private async Task<Uri?> ResolveAsync(Uri uri, HttpClient httpClient, CancellationToken cancellationToken)
	{
		if (_resolvers.FirstOrDefault(resolver => resolver.IsResolvable(uri)) is not { } provider) return null;

		try
		{
			var resolved = await provider.ResolveAsync(uri, httpClient, cancellationToken).ConfigureAwait(false);
			logger?.LogDebug("Cloud link resolved | Host: {Host} | Found: {Found}", uri.Host, resolved is not null);
			return resolved;
		}
		// A failure of the network is the caller's to try again.
		catch (Exception ex) when (ex is not (HttpRequestException or OperationCanceledException or IOException))
		{
			logger?.LogWarning(ex, "Cloud link could not be resolved | Host: {Host}", uri.Host);
			return null;
		}
	}

	/// <summary>Creates a new <see cref="HttpClient" /> with auto-redirect enabled (the default).</summary>
	private static HttpClient DefaultClient()
	{
		return new HttpClient(new HttpClientHandler { MaxAutomaticRedirections = 10 });
	}

	#endregion
}