/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Documents
 * File: SharedReads.cs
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
///     Lets everyone who needs the same file use one reading of it, however many ask and whether at once or in turn. A
///     file that was saved again is read again, and a reading nobody asked for in a while is let go.
/// </summary>
/// <remarks>
///     What is shared must be immutable and hold nothing that has to be released: the garbage collector takes it once
///     its last user is done.
/// </remarks>
/// <typeparam name="TKey">What tells one reading from another: the file, and all that decides how it is read.</typeparam>
/// <typeparam name="T">What a reading gives.</typeparam>
internal sealed class SharedReads<TKey, T>(TimeProvider time) where TKey : notnull where T : class
{
	/// <summary>How long a reading is kept after it was last asked for.</summary>
	internal static readonly TimeSpan Kept = TimeSpan.FromMinutes(1);

	private readonly Lock _lock = new();
	private readonly Dictionary<TKey, Entry> _entries = [];

	/// <summary>Gets the reading of a file, which is made by <paramref name="read" /> when there is none.</summary>
	/// <param name="key">What tells this reading from others.</param>
	/// <param name="path">The file that is read.</param>
	/// <param name="read">Reads the file. It is not cancelled, as others may wait for it too.</param>
	/// <param name="ct">Ends the wait, not the reading.</param>
	public async Task<Result<T>> GetAsync(TKey key, string path, Func<Result<T>> read, CancellationToken ct)
	{
		ct.ThrowIfCancellationRequested();
		// Taken before the file is read, so a save meanwhile makes the next one read again.
		var stamp = StampOf(path);
		Entry? entry;
		lock (_lock)
		{
			if (!_entries.TryGetValue(key, out entry) || entry.Stamp != stamp)
			{
				entry?.Timer.Dispose();
				entry = new Entry(stamp, Task.Run(read, CancellationToken.None));
				var added = entry;
				entry.Timer = time.CreateTimer(_ => Forget(key, added), null, Kept, Timeout.InfiniteTimeSpan);
				_entries[key] = entry;
			}
			else
			{
				entry.Timer.Change(Kept, Timeout.InfiniteTimeSpan);
			}
		}

		var isRead = false;
		try
		{
			var result = await entry.Reading.WaitAsync(ct).ConfigureAwait(false);
			isRead = result.TryGet(out _, out _);
			return result;
		}
		finally
		{
			// A problem may be gone the next time, such as another program that held the file.
			if (!isRead && entry.Reading.IsCompleted) Forget(key, entry);
		}
	}

	private void Forget(TKey key, Entry entry)
	{
		lock (_lock)
		{
			entry.Timer.Dispose();
			if (_entries.TryGetValue(key, out var now) && now == entry) _entries.Remove(key);
		}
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

	private sealed class Entry((DateTime Saved, long Length)? stamp, Task<Result<T>> reading)
	{
		public (DateTime Saved, long Length)? Stamp { get; } = stamp;
		public Task<Result<T>> Reading { get; } = reading;
		public ITimer Timer { get; set; } = null!;
	}
}
