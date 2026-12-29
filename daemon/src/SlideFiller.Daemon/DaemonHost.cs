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
	///     Loads the settings, recovers the stored workflows, serves clients, and on <paramref name="stopRequested" />, a
	///     shutdown request or after
	///     <paramref name="idleTimeout" /> with no client and no running workflow, pauses the workflows and flushes the store.
	/// </summary>
	/// <param name="services">The composed container; the database is already migrated.</param>
	/// <param name="idleTimeout">How long to wait with nothing to do before stopping.</param>
	/// <param name="stopRequested">Asks the daemon to stop; so does <c>daemon.shutdown</c>.</param>
	public static async Task RunAsync(IServiceProvider services, TimeSpan idleTimeout, CancellationToken stopRequested)
	{
		var shutdown = services.GetRequiredService<ShutdownSignal>().Token;
		using var stopped = CancellationTokenSource.CreateLinkedTokenSource(stopRequested, shutdown);
		var stop = stopped.Token;
		var log = services.GetRequiredService<DaemonLog>();
		var logger = services.GetRequiredService<ILoggerFactory>().CreateLogger(nameof(DaemonHost));
		log.Attach(services.GetRequiredService<EventRelay>().Announce);
		var runtime = services.GetRequiredService<Runtime>();
		var server = services.GetRequiredService<DaemonServer>();
		var time = services.GetRequiredService<TimeProvider>();
		runtime.Quiet += () => _ = Task.Run(() => GiveBack(runtime));

		await services.GetRequiredService<ISettingManager>().Load().ConfigureAwait(false);
		if (await runtime.RecoverAsync(stop).ConfigureAwait(false)) runtime.DeleteOrphans();

		using var stopServer = CancellationTokenSource.CreateLinkedTokenSource(stop);
		var serving = server.RunAsync(stopServer.Token);
		var updating = services.GetRequiredService<Updater>().RunAsync(stopServer.Token);
		var reason = "the server ended";
		try
		{
			var poll = TimeSpan.FromMilliseconds(Math.Clamp(idleTimeout.TotalMilliseconds / 5, 50, 5_000));
			using var timer = new PeriodicTimer(poll, time);
			var idleSince = time.GetTimestamp();
			while (await timer.WaitForNextTickAsync(stop).ConfigureAwait(false))
			{
				if (serving.IsCompleted) break;
				var busy = server.ClientCount > 0 || runtime.IsBusy;
				if (busy)
				{
					idleSince = time.GetTimestamp();
				}
				else if (time.GetElapsedTime(idleSince) >= idleTimeout)
				{
					reason = $"no client and no running workflow for {idleTimeout}";
					break;
				}
			}
		}
		catch (OperationCanceledException) when (stop.IsCancellationRequested)
		{
			reason = shutdown.IsCancellationRequested ? "a client asked for it" : "a stop signal";
		}
		finally
		{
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

	// A daemon that has nothing to do would otherwise keep what its runs needed. Never while a run works.
	private static void GiveBack(Runtime runtime)
	{
		if (!runtime.WaitIdleAsync().IsCompleted) return;

		GCSettings.LargeObjectHeapCompactionMode = GCLargeObjectHeapCompactionMode.CompactOnce;
		GC.Collect(2, GCCollectionMode.Aggressive, true, true);
	}
}