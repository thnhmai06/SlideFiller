/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Documents
 * File: SourceFiles.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using SlideFiller.Shared;

namespace SlideFiller.Infrastructure.Documents.Services;

/// <summary>
///     The one place that holds the files of the user that are only read. The first use of a file loads it, all uses at
///     the same time share it, and the last one releases it: nothing is kept for a use that may come later.
/// </summary>
internal sealed class SourceFiles
{
	private readonly Dictionary<object, Entry> _entries = [];
	private readonly Lock _lock = new();

	/// <summary>Uses a file, which is loaded by <paramref name="load" /> when nobody has it open.</summary>
	/// <param name="key">What tells this file from others, with all that decides how it is read.</param>
	/// <param name="path">The file on the disk. Saved again, it is loaded again for those who come after that.</param>
	/// <param name="load">Loads the file. It is not cancelled, as others may wait for it too.</param>
	/// <param name="ct">Ends the wait, not the loading.</param>
	/// <returns>The use, which ends when it is disposed, or why the file cannot be loaded.</returns>
	public async Task<Result<Use<T>>> OpenAsync<T>(object key, string path, Func<Result<T>> load, CancellationToken ct)
		where T : class, IDisposable
	{
		ct.ThrowIfCancellationRequested();
		// Taken before the file is read, so a save meanwhile makes the next one load it again.
		var stamp = StampOf(path);
		Entry? entry;
		lock (_lock)
		{
			if (!_entries.TryGetValue(key, out entry) || entry.Stamp != stamp)
				_entries[key] = entry = new Entry(stamp, Task.Run(load, CancellationToken.None));
			entry.Uses++;
		}

		var loading = (Task<Result<T>>)entry.Loading;
		var use = new Use<T>(() => End(key, entry, loading));
		try
		{
			if ((await loading.WaitAsync(ct).ConfigureAwait(false)).TryGet(out var file, out var problem))
			{
				use.File = file;
				return use;
			}

			// A problem may be gone the next time, such as another program that held the file.
			Forget(key, entry);
			use.Dispose();
			return problem;
		}
		catch
		{
			if (loading.IsFaulted) Forget(key, entry);
			use.Dispose();
			throw;
		}
	}

	private void End<T>(object key, Entry entry, Task<Result<T>> loading) where T : class, IDisposable
	{
		lock (_lock)
		{
			if (--entry.Uses > 0) return;
			Remove(key, entry);
		}

		// All may have stopped waiting before the file was there.
		_ = loading.ContinueWith(static loaded =>
			{
				if (loaded.IsCompletedSuccessfully && loaded.Result.TryGet(out var file, out _)) file.Dispose();
			}, CancellationToken.None, TaskContinuationOptions.ExecuteSynchronously, TaskScheduler.Default);
	}

	private void Forget(object key, Entry entry)
	{
		lock (_lock)
		{
			Remove(key, entry);
		}
	}

	// A file that was saved again has another entry under the same key, which stays.
	private void Remove(object key, Entry entry)
	{
		if (_entries.TryGetValue(key, out var now) && now == entry) _entries.Remove(key);
	}

	private static (DateTime Saved, long Length)? StampOf(string path)
	{
		try
		{
			var file = new FileInfo(path);
			return file.Exists ? (file.LastWriteTimeUtc, file.Length) : null;
		}
		catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
		{
			return null;
		}
	}

	private sealed class Entry((DateTime Saved, long Length)? stamp, Task loading)
	{
		public (DateTime Saved, long Length)? Stamp { get; } = stamp;
		public Task Loading { get; } = loading;
		public int Uses { get; set; }
	}
}

/// <summary>One use of a file that others may use too. Disposing it ends this use only.</summary>
/// <typeparam name="T">What the file is loaded into.</typeparam>
/// <param name="end">Ends the use.</param>
internal sealed class Use<T>(Action end) : IDisposable where T : class
{
	private Action? _end = end;

	/// <summary>Gets the loaded file.</summary>
	public T File { get; internal set; } = null!;

	/// <inheritdoc />
	public void Dispose()
	{
		Interlocked.Exchange(ref _end, null)?.Invoke();
	}
}
