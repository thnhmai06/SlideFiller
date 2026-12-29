/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Documents
 * File: WorkThread.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Collections.Concurrent;

namespace SlideFiller.Infrastructure.Documents.Services;

/// <summary>A thread that does one work after another, for a library whose objects must stay on one thread.</summary>
internal sealed class WorkThread : IDisposable
{
	private readonly BlockingCollection<Action> _works = [];

	/// <summary>Starts the thread, which waits for work.</summary>
	/// <param name="name">The name of the thread.</param>
	public WorkThread(string name)
	{
		new Thread(Work) { IsBackground = true, Name = name }.Start();
	}

	/// <summary>Ends the thread once the works handed in before are done. It does not wait for that.</summary>
	public void Dispose()
	{
		_works.CompleteAdding();
	}

	/// <summary>Does <paramref name="work" /> after all that was handed in before.</summary>
	/// <returns>A task that ends with the work, and fails with it.</returns>
	public Task RunAsync(Action work)
	{
		var done = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
		_works.Add(() =>
		{
			try
			{
				work();
				done.SetResult();
			}
			catch (Exception ex)
			{
				done.SetException(ex);
			}
		});
		return done.Task;
	}

	private void Work()
	{
		foreach (var work in _works.GetConsumingEnumerable()) work();
		_works.Dispose();
	}
}
