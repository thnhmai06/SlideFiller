/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Daemon
 * File: Program.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Text;
using SlideFiller.Hosts.Renderer;
using SlideFiller.Hosts.Server;
using Velopack;

namespace SlideFiller.Daemon;

/// <summary>Application entry point: picks the mode and hands over to its host.</summary>
internal static class Program
{
	/// <summary>Application entry point.</summary>
	/// <param name="args">
	///     Command-line arguments; <c>serve</c> (the default) runs the daemon, <c>render --file &lt;path&gt;</c> draws the
	///     slides of one file.
	/// </param>
	/// <returns>The process exit code.</returns>
	public static async Task<int> Main(string[] args)
	{
		// Chosen before anything of the daemon: a renderer has no update hooks, lock, log or database.
		if (args is ["render", .. var rest])
		{
			ConfigureEncoding();
			return await RendererHost.RunAsync(rest).ConfigureAwait(false);
		}

		// Must run before anything else — handles Velopack's install/uninstall/update hooks and may exit the
		// process immediately without returning.
		VelopackApp.Build().SetAutoApplyOnStartup(false).Run();

		ConfigureEncoding();

		return await ServerHost.RunAsync(args).ConfigureAwait(false);
	}

	/// <summary>Configures stderr to use UTF-8 so Serilog console output is transmitted correctly.</summary>
	private static void ConfigureEncoding()
	{
		Console.SetError(new StreamWriter(
			Console.OpenStandardError(),
			new UTF8Encoding(false),
			leaveOpen: true) { AutoFlush = true });
	}
}
