/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Daemon
 * File: DaemonHost.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Runtime;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using SlideFiller.Application.Settings.Ports;
using SlideFiller.Application.Updates.Services;
using SlideFiller.Application.Workflows.Services;
using SlideFiller.Daemon.Server;

namespace SlideFiller.Daemon;

/// <summary>The life of the daemon: start, serve, stop.</summary>
internal static class DaemonHost
{
	/// <summary>
	///     Loads the settings, recovers the stored workflows and serves clients until it is told to stop: by
	///     <paramref name="stopRequested" />, a shutdown request or the end of <paramref name="input" />. Then pauses the
	///     workflows and flushes the store.
	/// </summary>
	/// <param name="services">The composed container; the database is already migrated.</param>
	/// <param name="stopRequested">Asks the daemon to stop; so does <c>daemon.shutdown</c>.</param>
	/// <param name="input">
	///     The standard input of whoever started the daemon, which ends when that process is gone; <see langword="null" />
	///     for a daemon that follows nobody. What arrives on it is ignored.
	/// </param>
	public static async Task RunAsync(IServiceProvider services, CancellationToken stopRequested, Stream? input = null)
	{
		var shutdown = services.GetRequiredService<ShutdownSignal>().Token;
		// Never disposed: the thread that reads the input can outlive this method.
		var inputEnded = new CancellationTokenSource();
		using var stopped = CancellationTokenSource.CreateLinkedTokenSource(stopRequested, shutdown, inputEnded.Token);
		var stop = stopped.Token;
		var log = services.GetRequiredService<DaemonLog>();
		var logger = services.GetRequiredService<ILoggerFactory>().CreateLogger(nameof(DaemonHost));
		log.Attach(services.GetRequiredService<EventRelay>().Announce);
		var runtime = services.GetRequiredService<Runtime>();
		var server = services.GetRequiredService<DaemonServer>();
		runtime.Quiet += () => _ = Task.Run(() => GiveBack(runtime));

		await services.GetRequiredService<ISettingManager>().Load().ConfigureAwait(false);
		if (await runtime.RecoverAsync(stop).ConfigureAwait(false)) runtime.DeleteOrphans();

		using var stopServer = CancellationTokenSource.CreateLinkedTokenSource(stop);
		var serving = server.RunAsync(stopServer.Token);
		var updating = services.GetRequiredService<Updater>().RunAsync(stopServer.Token);
		// Only now: an input that has ended already must not cancel the recovery.
		if (input is not null) Follow(input, inputEnded);
		try
		{
			await serving.WaitAsync(stop).ConfigureAwait(false);
		}
		catch (OperationCanceledException) when (stop.IsCancellationRequested)
		{
		}
		finally
		{
			// Not told from the exception: the server ends on the same token and can be first.
			var reason = !stop.IsCancellationRequested ? "the server ended"
				: shutdown.IsCancellationRequested ? "a client asked for it"
				: inputEnded.IsCancellationRequested ? "standard input ended (serve --detached ignores it)"
				: "a stop signal";
			logger.LogInformation("Stopping: {Reason}.", reason);
			await stopServer.CancelAsync().ConfigureAwait(false);
			try
			{
				await serving.ConfigureAwait(false);
			}
			finally
			{
				await runtime.ShutdownAsync().ConfigureAwait(false);
				await updating.ConfigureAwait(false);
				log.Detach();
			}
		}
	}

	/// <summary>Cancels <paramref name="ended" /> when <paramref name="input" /> ends or cannot be read.</summary>
	private static void Follow(Stream input, CancellationTokenSource ended)
	{
		// A thread of its own that does not keep the process alive: a blocked read cannot be cancelled.
		new Thread(() =>
		{
			var buffer = new byte[256];
			try
			{
				while (input.Read(buffer) > 0)
				{
				}
			}
			catch (Exception exception) when (exception is IOException or UnauthorizedAccessException)
			{
			}

			ended.Cancel();
		}) { IsBackground = true, Name = "stdin" }.Start();
	}

	// A daemon that has nothing to do would otherwise keep what its runs needed. Never while a run works.
	private static void GiveBack(Runtime runtime)
	{
		if (!runtime.WaitIdleAsync().IsCompleted) return;

		GCSettings.LargeObjectHeapCompactionMode = GCLargeObjectHeapCompactionMode.CompactOnce;
		GC.Collect(2, GCCollectionMode.Aggressive, true, true);
	}
}