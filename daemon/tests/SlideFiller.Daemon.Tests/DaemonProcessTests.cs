/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Daemon.Tests
 * File: DaemonProcessTests.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using SlideFiller.Hosts.Server;
using System.Net;
using System.Net.Sockets;
using Contract = SlideFiller.Protocol.Contract;
using SlideFiller.Domain.Images.Cropping;
using System.ComponentModel;
using System.Diagnostics;
using FluentAssertions;
using Microsoft.Extensions.Logging;
using SlideFiller.Client;
using SlideFiller.Daemon.Tests.Examples;
using Point = SlideFiller.Protocol.Contract.Point;
using SlideFiller.Infrastructure.Logging.Tests;
using Microsoft.Data.Sqlite;
using Microsoft.Extensions.DependencyInjection;
using SlideFiller.Application.Generation.Models;
using SlideFiller.Application.Generation.Services;
using SlideFiller.Application.Workflows.Ports;
using SlideFiller.Domain.Generation.Jobs;
using SlideFiller.Domain.Generation.Recipes;
using SlideFiller.Domain.Workflows.Control;
using SlideFiller.Domain.Workflows.Jobs;
using SlideFiller.Domain.Workflows.Workflows;
using SlideFiller.Infrastructure.Generation;
using SlideFiller.Infrastructure.Workflows;
using SlideFiller.Domain.Documents.Presentations;
using SlideFiller.Domain.Documents.Workbooks;
using SlideFiller.Domain.Settings;
using Xunit;

namespace SlideFiller.Daemon.Tests;

/// <summary>
///     Starts the real daemon process on a unique pipe and a temporary user folder, so it can run beside a
///     developer's own daemon, and checks how it behaves as a process: the single-instance guard and shutdown.
/// </summary>
public sealed class DaemonProcessTests : IAsyncLifetime
{
	private static readonly TimeSpan Timeout = TimeSpan.FromSeconds(60);
	private readonly string _pipe = $"SlideFiller-test-{Guid.NewGuid():N}"[..28];
	private readonly List<Process> _started = [];
	private readonly string _user = Path.Combine(Path.GetTempPath(), $"sg-daemon-{Guid.NewGuid():N}");

	/// <inheritdoc />
	public ValueTask InitializeAsync()
	{
		return ValueTask.CompletedTask;
	}

	/// <inheritdoc />
	public ValueTask DisposeAsync()
	{
		foreach (var process in _started)
		{
			try
			{
				if (!process.HasExited) process.Kill(true);
			}
			catch (InvalidOperationException)
			{
			}

			process.Dispose();
		}

		try
		{
			if (Directory.Exists(_user)) Directory.Delete(_user, true);
			File.Delete(Path.Combine(
				Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "SlideFiller",
				$"{_pipe}.lock"));
		}
		catch (IOException)
		{
		}

		return ValueTask.CompletedTask;
	}

	/// <summary>Runs the daemon's own assembly through <c>dotnet</c>, which works on every platform.</summary>
	private Process StartDaemon(params string[] options)
	{
		var host = Environment.GetEnvironmentVariable("DOTNET_HOST_PATH") is { Length: > 0 } path ? path : "dotnet";
		return StartDaemon(new ProcessStartInfo(host, [Path.Combine(AppContext.BaseDirectory, "SlideFiller.Daemon.dll")]),
			options);
	}

	private Process StartDaemon(ProcessStartInfo info, params string[] options)
	{
		// Held open: the daemon stops when its standard input ends.
		info.RedirectStandardInput = true;
		info.RedirectStandardError = true;
		info.RedirectStandardOutput = true;
		info.ArgumentList.Add("--pipe");
		info.ArgumentList.Add(_pipe);
		foreach (var option in options) info.ArgumentList.Add(option);
		info.Environment["SLIDEFILLER_USER_PATH"] = _user;

		var process = Process.Start(info)!;
		_started.Add(process);
		process.OutputDataReceived += (_, _) => { };
		process.ErrorDataReceived += (_, _) => { };
		process.BeginOutputReadLine();
		process.BeginErrorReadLine();
		return process;
	}

	private async Task<int> ExitCodeAsync(Process daemon)
	{
		using var cts = new CancellationTokenSource(Timeout);
		await daemon.WaitForExitAsync(cts.Token);
		return daemon.ExitCode;
	}

	private async Task<Process> StartListeningDaemonAsync()
	{
		var process = StartDaemon();
		await using var client = await DaemonClient.ConnectAsync(_pipe, Timeout);
		return process;
	}

	/// <summary>The previews belong to the app and the renderers: a start leaves them.</summary>
	[Fact]
	public async Task Start_Previews_AreLeft()
	{
		var picture = Path.Combine(_user, "Previews", "a", "b", "1.png");
		Directory.CreateDirectory(Path.GetDirectoryName(picture)!);
		await File.WriteAllTextAsync(picture, "", TestContext.Current.CancellationToken);

		await StartListeningDaemonAsync();

		File.Exists(picture).Should().BeTrue();
	}

	/// <summary>
	///     A second daemon on the same pipe must exit quietly with code 0 while the first one keeps running.
	/// </summary>
	[Fact]
	public async Task Start_SecondDaemonOnSamePipe_ExitsWithZeroAndLeavesFirstRunning()
	{
		var first = await StartListeningDaemonAsync();

		var second = StartDaemon();
		using var cts = new CancellationTokenSource(Timeout);
		await second.WaitForExitAsync(cts.Token);

		second.ExitCode.Should().Be(0);
		first.HasExited.Should().BeFalse();
	}

	/// <summary>
	///     A shutdown request stops the daemon with exit code 0 on every OS, and a new daemon can take the pipe right after.
	/// </summary>
	[Fact]
	public async Task Shutdown_ClientRequest_ExitsWithZeroAndFreesThePipe()
	{
		var daemon = await StartListeningDaemonAsync();

		await using (var client = await DaemonClient.ConnectAsync(_pipe, Timeout))
		{
			await client.ShutdownAsync().WaitAsync(Timeout);
		}

		using var cts = new CancellationTokenSource(Timeout);
		await daemon.WaitForExitAsync(cts.Token);

		daemon.ExitCode.Should().Be(0);
		var next = await StartListeningDaemonAsync();
		next.HasExited.Should().BeFalse();
	}

	/// <summary>
	///     The end of standard input stops the daemon as <c>daemon.shutdown</c> does: a run at work is paused and saved.
	/// </summary>
	[Fact]
	public async Task Stdin_ClosedWhileRunning_PausesTheRunAndExitsWithZero()
	{
		// A picture that is asked for and never answered keeps the run at work.
		using var picture = new TcpListener(IPAddress.Loopback, 0);
		picture.Start();
		var workbook = InUser("Grades.csv");
		WriteFile(workbook,
			$"Provider,Photo\nAlpha,http://127.0.0.1:{((IPEndPoint)picture.LocalEndpoint).Port}/photo.png\n");
		Directory.CreateDirectory(InUser("out"));
		var template = Path.Combine(AppContext.BaseDirectory, "fixtures", "data", "Template.pptx");
		var daemon = await StartListeningDaemonAsync();
		await using (var client = await DaemonClient.ConnectAsync(_pipe, Timeout))
		{
			await client.RunAsync(new Contract.GenerationRequest("Term 2", InUser("out"), Contract.ResultType.Pptx, false, new Contract.Recipe([
				new Contract.Mapping([new Contract.SheetSource(new Contract.WorkbookFile(workbook), "Grades")], new Contract.TemplateSlide(template, 1),
					[new Contract.TextMapping(["Provider"], ["Provider"])],
					[new Contract.ImageMapping(["Picture 7"], ["Photo"], [new Contract.InterestCrop(InterestType.All)])], false)
			]))).WaitAsync(Timeout);
		}

		using var cts = new CancellationTokenSource(Timeout);
		using var download = await picture.AcceptTcpClientAsync(cts.Token);
		daemon.StandardInput.Close();

		(await ExitCodeAsync(daemon)).Should().Be(0);
		ReadLog().Should().Contain("Stopping: standard input ended");

		await StartListeningDaemonAsync();
		await using var next = await DaemonClient.ConnectAsync(_pipe, Timeout);
		var listed = await next.ListRunsAsync().WaitAsync(Timeout);
		listed.Runs.Should().ContainSingle().Which.Status.Should().Be(Status.Paused);
	}

	/// <summary>
	///     A library that loads while a read of standard input is pending does not hang the daemon. On Windows one with a
	///     static C runtime asks for the type of the standard handles as it loads; the face detector is such a library, and
	///     the first crop around a face loads it.
	/// </summary>
	[Fact]
	public async Task Stdin_HeldOpen_DoesNotHangTheFirstFaceCrop()
	{
		await StartListeningDaemonAsync();

		(await CropAroundFaceAsync()).Status.Should().Be(Status.Complete);
	}

	/// <summary>
	///     The face detector loads from a folder whose name has accents. Only the daemon's own program carries the manifest
	///     that Windows needs for it, so this test does not start it through <c>dotnet</c>.
	/// </summary>
	[Fact]
	public async Task FaceCrop_ProgramInFolderWithAccents_LoadsTheDetector()
	{
		var folder = InUser("Máy tính");
		foreach (var file in Directory.EnumerateFiles(AppContext.BaseDirectory, "*", SearchOption.AllDirectories))
		{
			var copy = Path.Combine(folder, Path.GetRelativePath(AppContext.BaseDirectory, file));
			Directory.CreateDirectory(Path.GetDirectoryName(copy)!);
			File.Copy(file, copy);
		}

		var program = Path.Combine(folder, OperatingSystem.IsWindows() ? "SlideFiller.Daemon.exe" : "SlideFiller.Daemon");
		var daemon = StartDaemon(new ProcessStartInfo(program));
		var run = await CropAroundFaceAsync();

		run.Status.Should().Be(Status.Complete);
		var log = await File.ReadAllTextAsync(run.LogPath, TestContext.Current.CancellationToken);
		log.Should().Contain("Item.CropSkipped", "the detector looked at the picture, which has no face")
			.And.NotContain("Item.CropFailed");

		// Windows deletes no program that still runs.
		daemon.StandardInput.Close();
		await ExitCodeAsync(daemon);
	}

	/// <summary>Runs one row whose picture is cropped around a face, until the run is over.</summary>
	private async Task<Contract.Run> CropAroundFaceAsync()
	{
		var picture = Path.Combine(AppContext.BaseDirectory, "fixtures", "pictures", "drawing.bmp");
		var workbook = InUser("Grades.csv");
		WriteFile(workbook, $"Provider,Photo\nAlpha,\"{picture}\"\n");
		Directory.CreateDirectory(InUser("out"));
		var template = Path.Combine(AppContext.BaseDirectory, "fixtures", "data", "Template.pptx");
		await using var client = await DaemonClient.ConnectAsync(_pipe, Timeout);
		await client.RunAsync(new Contract.GenerationRequest("Faces", InUser("out"), Contract.ResultType.Pptx, true,
			new Contract.Recipe([
				new Contract.Mapping([new Contract.SheetSource(new Contract.WorkbookFile(workbook), "Grades")],
					new Contract.TemplateSlide(template, 1), [],
					[new Contract.ImageMapping(["Picture 7"], ["Photo"],
						[new Contract.AnchorCrop(new Point(0.5f, 0.5f), new Point(0.5f, 0.5f), AnchorType.Face)])], false)
			]))).WaitAsync(Timeout);

		var clock = Stopwatch.StartNew();
		Contract.Run run;
		while (!(run = (await client.ListRunsAsync().WaitAsync(Timeout)).Runs.Single()).Status.IsOver)
		{
			clock.Elapsed.Should().BeLessThan(Timeout,
				"the run that crops around a face has to end while standard input is held open");
			await Task.Delay(100, TestContext.Current.CancellationToken);
		}

		return run;
	}

	/// <summary>
	///     A detached daemon ignores standard input, also one that has ended before it started, as <c>/dev/null</c> has.
	/// </summary>
	[Fact]
	public async Task Stdin_EndedForADetachedDaemon_KeepsServing()
	{
		var daemon = StartDaemon("--detached");
		daemon.StandardInput.Close();

		await using (var client = await DaemonClient.ConnectAsync(_pipe, Timeout))
		{
			await client.ListRunsAsync().WaitAsync(Timeout);
			daemon.HasExited.Should().BeFalse();
			await client.ShutdownAsync().WaitAsync(Timeout);
		}

		(await ExitCodeAsync(daemon)).Should().Be(0);
		ReadLog().Should().Contain("Stopping: a client asked for it").And.NotContain("standard input");
	}

	/// <summary>Without <c>--detached</c>, standard input that has ended already stops the daemon as soon as it serves.</summary>
	[Fact]
	public async Task Start_StdinAlreadyEnded_StopsAtOnce()
	{
		var daemon = StartDaemon();
		daemon.StandardInput.Close();

		(await ExitCodeAsync(daemon)).Should().Be(0);
		ReadLog().Should().Contain("Stopping: standard input ended");
	}

	/// <summary>What the daemon does not understand is refused, so that a mistyped option is not silently left out.</summary>
	[Theory]
	[InlineData("--detatched")]
	[InlineData("more")]
	[InlineData("--pipe")]
	public async Task Start_UnknownArgument_ExitsWithTwo(string argument)
	{
		var daemon = StartDaemon(argument);

		(await ExitCodeAsync(daemon)).Should().Be(2);
	}

	/// <summary>
	///     SIGTERM must stop the daemon cleanly: exit code 0, not an abort.
	/// </summary>
	[Fact]
	public async Task Stop_Sigterm_ExitsWithZero()
	{
		Assert.SkipWhen(OperatingSystem.IsWindows(), "SIGTERM does not exist on Windows.");
		var daemon = await StartListeningDaemonAsync();

		using var kill = Process.Start("kill", ["-TERM", daemon.Id.ToString()])!;
		await kill.WaitForExitAsync();
		using var cts = new CancellationTokenSource(Timeout);
		await daemon.WaitForExitAsync(cts.Token);

		daemon.ExitCode.Should().Be(0);
	}

	/// <summary>
	///     The real process writes its log in the user folder, keeps only the newest twenty files, says why it stopped,
	///     writes nothing below Information, and a client learns where the log of the run it is connected to is.
	/// </summary>
	[Fact]
	public async Task Log_ProcessRun_IsNumberedPrunedAndServedToClients()
	{
		var folder = Path.Combine(_user, "Logs", "System");
		Directory.CreateDirectory(folder);
		foreach (var i in Enumerable.Range(1, 25))
			await File.WriteAllTextAsync(Path.Combine(folder, $"2001-01-{i:00}_00-00-00.log"), "");
		var daemon = await StartListeningDaemonAsync();

		string logPath;
		await using (var client = await DaemonClient.ConnectAsync(_pipe, Timeout))
		{
			logPath = (await client.GetInfoAsync().WaitAsync(Timeout)).LogPath;
			await client.ShutdownAsync().WaitAsync(Timeout);
		}

		using var cts = new CancellationTokenSource(Timeout);
		await daemon.WaitForExitAsync(cts.Token);

		var files = Directory.GetFiles(folder, "*.log");
		files.Should().HaveCount(SystemLogs.Kept);
		logPath.Should().Be(files.OrderDescending().First());
		var file = new SystemLogReader().ReadAll(logPath).ToList();
		file.Select(e => e.Number).Should().Equal(Enumerable.Range(1, file.Count).Select(n => (long)n));
		file.Should().NotContain(e => e.Level < LogLevel.Information);
		file.Select(e => e.Message).Should().Contain(m => m.StartsWith("Ready on pipe", StringComparison.Ordinal))
			.And.Contain(m =>
				m.StartsWith("Stopping: ", StringComparison.Ordinal) &&
				m.Contains("a client asked for it", StringComparison.Ordinal));
	}

	/// <summary>The client in Python that follows the events, on the page for client authors, works as it stands there.</summary>
	[Fact]
	public async Task FollowExample_RunsAgainstARealDaemon()
	{
		Assert.SkipWhen(OperatingSystem.IsWindows(), "The example connects to a Unix socket.");
		await StartListeningDaemonAsync();

		using var example = await StartPythonAsync(await ReadExampleAsync("## Follow every event", "python"));

		(await example.StandardOutput.ReadLineAsync().WaitAsync(Timeout)).Should().Be("revision 0");
		await using (var client = await DaemonClient.ConnectAsync(_pipe, Timeout))
		{
			await client.ShutdownAsync().WaitAsync(Timeout);
		}

		(await example.StandardOutput.ReadToEndAsync().WaitAsync(Timeout)).Should().EndWith("closed\n");
		await example.WaitForExitAsync().WaitAsync(Timeout);
		example.ExitCode.Should().Be(0);
	}

	/// <summary>The client in Python of the tutorial makes the presentation it promises.</summary>
	[Fact]
	public async Task TutorialInPython_MakesThePresentation()
	{
		Assert.SkipWhen(OperatingSystem.IsWindows(), "The example connects to a Unix socket.");
		await StartListeningDaemonAsync();
		var code = (await ReadExampleAsync("## Write the client in Python", "python"))
			.Replace("CoreFxPipe_play", $"CoreFxPipe_{_pipe}");

		using var example = await StartPythonAsync(code, Sample("Staff.xlsx"), Sample("TeamCard.pptx"), InUser("out"),
			"Staff 1");

		(await example.StandardOutput.ReadToEndAsync().WaitAsync(Timeout))
			.Should().EndWith("Complete 4 of 4\nThe run is Complete with 0 warnings\n");
		File.Exists(InUser("out", "TeamCard", "Staff", "Design.pptx")).Should().BeTrue();
	}

	/// <summary>The client in C# of the tutorial makes the presentation it promises, and the page shows the code that ran.</summary>
	[Fact]
	public async Task TutorialInCSharp_MakesThePresentation()
	{
		await StartListeningDaemonAsync();
		var output = new StringWriter { NewLine = "\n" };

		await new StaffCards().MakeAsync(_pipe, "Staff 2", Sample("Staff.xlsx"), Sample("TeamCard.pptx"), InUser("out"), output)
			.WaitAsync(Timeout);

		output.ToString().Should().EndWith("Complete 4 of 4\nThe run is Complete with 0 warnings\n");
		File.Exists(InUser("out", "TeamCard", "Staff", "Design.pptx")).Should().BeTrue();
		var source = await ReadRepositoryAsync("daemon", "tests", "SlideFiller.Daemon.Tests", "Examples", "StaffCards.cs");
		source.Replace("\t", "    ").TrimEnd().Should()
			.EndWith(await ReadExampleAsync("## Write the client in C#", "csharp"));
	}

	private static string InRepository(params string[] parts)
	{
		var root = new DirectoryInfo(AppContext.BaseDirectory);
		while (!File.Exists(Path.Combine(root!.FullName, "AGENTS.md"))) root = root.Parent;
		return Path.Combine([root.FullName, .. parts]);
	}

	private static string Sample(string name)
	{
		return InRepository("docs", "guide", "samples", name);
	}

	private static async Task<string> ReadRepositoryAsync(params string[] parts)
	{
		return (await File.ReadAllTextAsync(InRepository(parts))).ReplaceLineEndings("\n");
	}

	/// <summary>Reads the first block of code in a language below a heading of the page for client authors.</summary>
	private static async Task<string> ReadExampleAsync(string heading, string language)
	{
		var page = await ReadRepositoryAsync("docs", "dev", "protocol", "write-a-client.md");
		return page.Split($"\n{heading}\n")[1].Split($"```{language}\n")[1].Split("\n```")[0];
	}

	private async Task<Process> StartPythonAsync(string code, params string[] arguments)
	{
		Directory.CreateDirectory(_user);
		var script = InUser("example.py");
		await File.WriteAllTextAsync(script, code);
		var start = new ProcessStartInfo("python3", [script, .. arguments]) { RedirectStandardOutput = true };
		start.Environment["SLIDEFILLER_PIPE"] = _pipe;
		try
		{
			return Process.Start(start)!;
		}
		catch (Win32Exception)
		{
			Assert.Skip("python3 is not installed.");
			throw;
		}
	}

	/// <summary>A file that is no database is deleted with all that its runs left, and the daemon starts with a new one.</summary>
	[Fact]
	public async Task Start_DamagedDatabase_DeletesItAndWhatItsRunsLeft()
	{
		var database = InUser("Runs", "Data.db");
		WriteFile(database, "this is not a database, and it is long enough to have a header");
		WriteFile(InUser("Runs", "Working", "gone", "a.pptx"), "x");
		WriteFile(InUser("Logs", "Runs", "gone.log"), "x");

		var (runs, log) = await RunOnceAsync();

		runs.Should().BeEmpty();
		log.Should().Contain("The database was damaged");
		Directory.GetFiles(InUser("Runs"), "*broken*").Should().BeEmpty();
		Directory.Exists(InUser("Runs", "Working", "gone")).Should().BeFalse();
		File.Exists(InUser("Logs", "Runs", "gone.log")).Should().BeFalse();
	}

	/// <summary>Damage that only shows when the rows are read replaces the database too.</summary>
	[Fact]
	public async Task Start_DamagedRows_ReplacesTheDatabase()
	{
		await StoreRunsAsync([.. Enumerable.Range(1, 200).Select(i => ($"run{i:000}", true))]);
		var database = InUser("Runs", "Data.db");
		var bytes = await File.ReadAllBytesAsync(database);
		// The last pages hold rows; the schema and the migration history are at the front.
		bytes.AsSpan(bytes.Length - (3 * 4096)).Fill(0xFF);
		await File.WriteAllBytesAsync(database, bytes);

		var (runs, log) = await RunOnceAsync();

		runs.Should().BeEmpty();
		log.Should().Contain("The database was damaged");
	}

	/// <summary>A row that cannot be read skips its run only, and nothing is cleaned away.</summary>
	[Fact]
	public async Task Start_OneUnreadableRun_ServesTheOthersAndKeepsTheFolders()
	{
		await StoreRunsAsync(("good", true), ("bad", false));
		WriteFile(InUser("Runs", "Cache", "gone", "a"), "x");

		var (runs, log) = await RunOnceAsync();

		runs.Should().Equal("good");
		log.Should().Contain("bad");
		File.Exists(InUser("Runs", "Cache", "gone", "a")).Should().BeTrue();
	}

	/// <summary>Folders of no stored run are removed, and those of a stored one stay.</summary>
	[Fact]
	public async Task Start_OrphanFolders_RemovesThemAndKeepsThoseOfRuns()
	{
		await StoreRunsAsync(("good", true));
		foreach (var root in new[] { "Cache", "Working" })
		foreach (var run in new[] { "good", "gone" })
			WriteFile(InUser("Runs", root, run, "a"), "x");

		await RunOnceAsync();

		foreach (var root in new[] { "Cache", "Working" })
		{
			Directory.Exists(InUser("Runs", root, "good")).Should().BeTrue();
			Directory.Exists(InUser("Runs", root, "gone")).Should().BeFalse();
		}
	}

	/// <summary>Settings that are not JSON are replaced by the defaults.</summary>
	[Fact]
	public async Task Start_BrokenSettings_AreReplacedByDefaults()
	{
		var settings = InUser("Settings", "UserSettings.json");
		WriteFile(settings, "{ broken");

		await RunOnceAsync();

		Directory.GetFiles(InUser("Settings"), "*broken*").Should().BeEmpty();
		(await File.ReadAllTextAsync(settings)).Should().Contain("Application");
	}

	/// <summary>Settings without read permission are never written over; an update is refused.</summary>
	[Fact]
	public async Task Start_UnreadableSettings_LeavesTheFileAlone()
	{
		Assert.SkipWhen(OperatingSystem.IsWindows() || Environment.IsPrivilegedProcess,
			"Needs a file its owner cannot read.");
		if (OperatingSystem.IsWindows()) return;
		var settings = InUser("Settings", "UserSettings.json");
		WriteFile(settings, "mine");
		File.SetUnixFileMode(settings, UnixFileMode.None);
		var daemon = await StartListeningDaemonAsync();

		await using (var client = await DaemonClient.ConnectAsync(_pipe, Timeout))
		{
			var update = () => client.UpdateSettingsAsync(new SettingPatch
				{ Performance = new SettingPatch.PerformancePatch { MaxConcurrentWorksheets = 7 } }).WaitAsync(Timeout);
			await update.Should().ThrowAsync<DaemonException>();
			await client.ShutdownAsync().WaitAsync(Timeout);
		}

		using var cts = new CancellationTokenSource(Timeout);
		await daemon.WaitForExitAsync(cts.Token);
		File.SetUnixFileMode(settings, UnixFileMode.UserRead | UnixFileMode.UserWrite);
		(await File.ReadAllTextAsync(settings)).Should().Be("mine");
	}

	/// <summary>A database that cannot be opened stays where it is, and the log says why the daemon ended.</summary>
	[Fact]
	public async Task Start_MigrationFails_LogsItAndKeepsTheDatabase()
	{
		// A folder in the place of the database: SQLite cannot open it, and it is not damage.
		Directory.CreateDirectory(InUser("Runs", "Data.db"));

		var daemon = StartDaemon();
		using var cts = new CancellationTokenSource(Timeout);
		await daemon.WaitForExitAsync(cts.Token);

		daemon.ExitCode.Should().Be(1);
		ReadLog().Should().Contain("SQLite Error");
		Directory.Exists(InUser("Runs", "Data.db")).Should().BeTrue();
	}

	private string InUser(params string[] parts)
	{
		return Path.Combine([_user, .. parts]);
	}

	private static void WriteFile(string path, string content)
	{
		Directory.CreateDirectory(Path.GetDirectoryName(path)!);
		File.WriteAllText(path, content);
	}

	private string ReadLog()
	{
		return string.Concat(Directory.GetFiles(InUser("Logs", "System"), "*.log").Select(File.ReadAllText));
	}

	/// <summary>Starts a daemon, asks for its runs, stops it and reads its log.</summary>
	private async Task<(IReadOnlyList<string> Runs, string Log)> RunOnceAsync()
	{
		var daemon = await StartListeningDaemonAsync();
		IReadOnlyList<string> runs;
		await using (var client = await DaemonClient.ConnectAsync(_pipe, Timeout))
		{
			runs = [.. (await client.ListRunsAsync().WaitAsync(Timeout)).Runs.Select(run => run.Name)];
			await client.ShutdownAsync().WaitAsync(Timeout);
		}

		using var cts = new CancellationTokenSource(Timeout);
		await daemon.WaitForExitAsync(cts.Token);
		return (runs, ReadLog());
	}

	/// <summary>Stores paused-to-be runs as a daemon would have; an unreadable one has an input that is not JSON.</summary>
	private async Task StoreRunsAsync(params (string Name, bool Readable)[] runs)
	{
		Directory.CreateDirectory(InUser("Runs"));
		var database = new SqliteConnectionStringBuilder { DataSource = InUser("Runs", "Data.db"), Pooling = false };
		Infrastructure.Workflows.Registration.MigrateDatabase(database);

		var services = new ServiceCollection();
		services.AddLogging();
		services.AddGenerationServices();
		services.AddWorkflowServices();
		services.AddSingleton(database);
		await using var provider = services.BuildServiceProvider();
		var codec = provider.GetRequiredService<IStateCodec>();
		var store = provider.GetRequiredService<IWorkflowStore>();
		var now = DateTimeOffset.UtcNow;
		foreach (var (name, readable) in runs)
		{
			var plan = new PresentationPlan(
				new WorksheetSource(new WorkbookIdentifier(InUser("data.xlsx")), new WorksheetIdentifier("Sheet1"),
					null, null),
				new PresentationSource(new PresentationIdentifier(InUser("template.pptx")), new SlideIdentifier(1)),
				[], [], InUser("out", name, "Sheet1.pptx"), false)
			{
				TemplateName = "template", WorkbookName = "data", Name = "Sheet1"
			};
			var input = new GenerationInput(new GenerationRequest(name, InUser("out"), ResultType.Pptx, false,
				new Recipe([])), [plan]);
			await store.AddAsync(
				new WorkflowRecord(name, GenerationRun.KindName, readable ? codec.Write(input) : "{", 1, 1, now, null),
				[new JobRecord(name, "template/data/Sheet1", "worksheet", Status.Paused, 1, 1, 0, null, null, "{}", now)]);
		}
	}
}
