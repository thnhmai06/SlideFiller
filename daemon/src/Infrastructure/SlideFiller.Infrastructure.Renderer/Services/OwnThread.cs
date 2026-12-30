/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Renderer
 * File: OwnThread.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Collections.Concurrent;

namespace SlideFiller.Infrastructure.Renderer.Services;

/// <summary>One thread that runs what it is given, one after another.</summary>
internal sealed class OwnThread : IDisposable
{
	private readonly BlockingCollection<Action> _work = [];

	/// <summary>Starts the thread. It does not keep the process alive.</summary>
	public OwnThread()
	{
		new Thread(() =>
		{
			foreach (var work in _work.GetConsumingEnumerable()) work();
		}) { IsBackground = true }.Start();
	}

	/// <summary>Ends the thread once it has run what it has.</summary>
	public void Dispose()
	{
		_work.CompleteAdding();
	}

	/// <summary>Runs <paramref name="function" /> on the thread and waits for it.</summary>
	/// <param name="function">What to run.</param>
	/// <returns>What it returned.</returns>
	public T Run<T>(Func<T> function)
	{
		var done = new TaskCompletionSource<T>();
		_work.Add(() =>
		{
			try
			{
				done.SetResult(function());
			}
			catch (Exception ex)
			{
				done.SetException(ex);
			}
		});
		return done.Task.GetAwaiter().GetResult();
	}
}
