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

using System.Globalization;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using Microsoft.Data.Sqlite;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Serilog;
using Serilog.Events;
using SlideFiller.Infrastructure.Logging.Adapters;
using SlideFiller.Infrastructure.Storage.Services;
using SlideFiller.Protocol;
using SlideFiller.Daemon.Server;
using SlideFiller.Hosts.Renderer;
using Velopack;
using Registration = SlideFiller.Infrastructure.Workflows.Registration;

namespace SlideFiller.Daemon;

/// <summary>
///     Application entry point: the headless daemon. Bootstraps the single-instance guard, system logging and DB
///     migration, then serves clients on the pipe until it is told to stop or has been idle for a while.
/// </summary>
internal static partial class Program
{
	/// <summary>How long the daemon waits with no client and no running workflow before it stops.</summary>
	public static readonly TimeSpan IdleTimeout = TimeSpan.FromMinutes(5);

	/// <summary>The ASCII art the system log opens with.</summary>
	private const string Banner = """
   _____ _ _     _      ______ _ _ _
  / ____| (_)   | |    |  ____(_) | |
 | (___ | |_  __| | ___| |__   _| | |_ ___ _ __
  \___ \| | |/ _` |/ _ \  __| | | | __/ _ \ '__|
  ____) | | | (_| |  __/ |    | | | ||  __/ |
 |_____/|_|_|\__,_|\___|_|    |_|_|\__\___|_|
""";

	[GeneratedRegex("^[A-Za-z0-9_-]+$")]
	private static partial Regex PipeNameFormat();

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

		var command = args.Length > 0 && !args[0].StartsWith('-') ? args[0] : "serve";
		if (command != "serve")
		{
			await Console.Error.WriteLineAsync($"Unknown command '{command}'. Usage: {NameAndPaths.Application.Name} [serve] | render --file <pptx>");
			return 2;
		}

		var bootstrapConfiguration = new ConfigurationBuilder()
			.SetBasePath(NameAndPaths.BasePath)
			.AddJsonFile("appsettings.json")
			.AddEnvironmentVariables()
			.AddCommandLine(args)
			.Build();

		// The pipe name becomes the lock's file name, so it must be a plain name. `--pipe` lets tests run a real
		// daemon beside the developer's own. Only the command line counts: a PIPE environment variable must not.
		var pipe = new ConfigurationBuilder().AddCommandLine(args).Build()["pipe"] ?? PipeName.Current;
		if (!PipeNameFormat().IsMatch(pipe))
		{
			await Console.Error.WriteLineAsync($"Invalid pipe name '{pipe}': use only letters, digits, '_' and '-'.");
			return 2;
		}

		// The lock guards only the daemon, and its scope is the pipe's.
		using var instanceLock = new SingleInstanceLock(NameAndPaths.AppLocker.LockPath(pipe));
		if (!instanceLock.TryAcquire())
		{
			await Console.Error.WriteLineAsync(
				$"{NameAndPaths.Application.Name} daemon is already running for this user. Exiting.");
			return 0;
		}

		var systemLog = BootstrapSystemLogger(bootstrapConfiguration);
		RegisterExceptionHandlers();

		try
		{
			PrintMetadata();
			SystemLogs.Prune(Path.GetDirectoryName(systemLog.Path)!, systemLog.Path, SystemLogs.Kept);
			NameAndPaths.InitializeDirectories();

			var database = new SqliteConnectionStringBuilder(NameAndPaths.RunsFolder.ConnectionString);
			var damage = Registration.MigrateDatabase(database);
			if (damage is not null)
				Log.Error(damage, "The database was damaged and was deleted, and a new one was made. Its runs are gone.");

			Log.Information("Daemon starting... (PID: {ProcessId})", Environment.ProcessId);
			var services = new ServiceCollection();
			Composition.Compose(services, bootstrapConfiguration, new DaemonOptions { PipeName = pipe }, systemLog);
			await using var provider = services.BuildServiceProvider();

			using var stop = new CancellationTokenSource();
			using var interrupt = PosixSignalRegistration.Create(PosixSignal.SIGINT, context =>
			{
				context.Cancel = true;
				stop.Cancel();
			});
			using var terminate = PosixSignalRegistration.Create(PosixSignal.SIGTERM, context =>
			{
				context.Cancel = true;
				stop.Cancel();
			});

			await DaemonHost.RunAsync(provider, IdleTimeout, stop.Token).ConfigureAwait(false);
			return 0;
		}
		catch (Exception ex)
		{
			Log.Fatal(ex, "Fatal exception in Main");
			return 1;
		}
		finally
		{
			Log.Information("Goodbye!");
			await Log.CloseAndFlushAsync().ConfigureAwait(false);
		}
	}

	/// <summary>Configures stderr to use UTF-8 so Serilog console output is transmitted correctly.</summary>
	private static void ConfigureEncoding()
	{
		Console.SetError(new StreamWriter(
			Console.OpenStandardError(),
			new UTF8Encoding(false),
			leaveOpen: true) { AutoFlush = true });
	}

	/// <summary>
	///     Configures the global Serilog logger (numbered file + stderr sinks) for pre-DI logging. Entries reach the
	///     clients through the returned log once the daemon attaches its publisher.
	/// </summary>
	private static DaemonLog BootstrapSystemLogger(IConfiguration configuration)
	{
		var systemLogDirectory = NameAndPaths.LogsFolder.SystemPath;
		Directory.CreateDirectory(systemLogDirectory);
		var log = new DaemonLog(Path.Combine(systemLogDirectory, $"{DateTime.Now:yyyy-MM-dd_HH-mm-ss}.log"));

		var level = configuration.GetValue("Logging:System:MinimumLevel", LogEventLevel.Information);
		var serilogLogger = new LoggerConfiguration()
			.MinimumLevel.Is(level)
			.Enrich.FromLogContext()
			.WriteTo.Sink(new SystemLogSink(log.Path, log.Write))
			.WriteTo.Console(new ConsoleLogFormatter(), standardErrorFromLevel: LogEventLevel.Verbose)
			.CreateLogger();

		Log.Logger = serilogLogger;
		return log;
	}

	/// <summary>Writes the ASCII art banner, the version and the machine to the system log.</summary>
	private static void PrintMetadata()
	{
		var assembly = typeof(Program).Assembly;
		var version =
			assembly.GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion
			?? assembly.GetName().Version?.ToString()
			?? "unknown";

		foreach (var line in Banner.Split('\n')) Log.Information(line);
		Log.Information("{Name:l} v{Version:l}", NameAndPaths.Application.Name, version);
		Log.Information("System: {Os:l}, {Architecture:l}, {Runtime:l}, {Processors} processors, {Memory:F1} GiB of memory",
			RuntimeInformation.OSDescription, RuntimeInformation.ProcessArchitecture.ToString(),
			RuntimeInformation.FrameworkDescription, Environment.ProcessorCount,
			GC.GetGCMemoryInfo().TotalAvailableMemoryBytes / 1024d / 1024 / 1024);
		Log.Information("Culture: {Culture:l}, time zone {TimeZone:l}", CultureInfo.CurrentCulture.Name,
			TimeZoneInfo.Local.Id);
		Log.Information("Command line: {CommandLine:l}", Environment.CommandLine);
		try
		{
			var drive = new DriveInfo(Path.GetPathRoot(AppContext.BaseDirectory)!);
			Log.Information("Drive {Drive:l}: {Format:l}, {Free:F1} of {Total:F1} GiB free", drive.Name, drive.DriveFormat,
				drive.AvailableFreeSpace / 1024d / 1024 / 1024, drive.TotalSize / 1024d / 1024 / 1024);
		}
		catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or ArgumentException)
		{
			// A network folder is no drive.
			Log.Information("The space on the drive is unknown: {Reason:l}", ex.Message);
		}
	}

	/// <summary>Registers process-wide unhandled exception and task exception handlers.</summary>
	private static void RegisterExceptionHandlers()
	{
		AppDomain.CurrentDomain.UnhandledException += (_, e) =>
		{
			if (e.ExceptionObject is Exception ex)
				Log.Fatal(ex, "Unhandled AppDomain exception. IsTerminating: {IsTerminating}",
					e.IsTerminating);
		};

		TaskScheduler.UnobservedTaskException += (_, e) =>
		{
			Log.Error(e.Exception, "A task failed and nobody looked at it.");
#if !DEBUG
            e.SetObserved();
#endif
		};
	}
}