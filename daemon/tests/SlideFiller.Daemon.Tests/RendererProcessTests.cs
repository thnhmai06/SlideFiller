/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Daemon.Tests
 * File: RendererProcessTests.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Diagnostics;
using System.Text.Json;
using FluentAssertions;
using SlideFiller.Client;
using Xunit;

namespace SlideFiller.Daemon.Tests;

/// <summary>Tests of <c>render</c>, run as the process that the app starts.</summary>
[Trait("Category", "Integration")]
public sealed class RendererProcessTests : IDisposable
{
	// Only a guard against a hang: nothing is sequenced by it.
	private static readonly TimeSpan Guard = TimeSpan.FromMinutes(1);

	private readonly string _file;
	private readonly List<Process> _started = [];
	private readonly string _user = Path.Combine(Path.GetTempPath(), $"sg-renderer-{Guid.NewGuid():N}");

	/// <summary>Copies the template into a folder of its own, which also holds the pictures.</summary>
	public RendererProcessTests()
	{
		Directory.CreateDirectory(_user);
		_file = Path.Combine(_user, "Template.pptx");
		File.Copy(Path.Combine(AppContext.BaseDirectory, "fixtures", "data", "Template.pptx"), _file);
	}

	/// <inheritdoc />
	public void Dispose()
	{
		foreach (var process in _started)
		{
			if (!process.HasExited) process.Kill();
			process.WaitForExit();
			process.Dispose();
		}

		Directory.Delete(_user, true);
	}

	/// <summary>Wrong arguments end with code 2 and say so on stderr.</summary>
	[Theory]
	[InlineData]
	[InlineData("--file")]
	[InlineData("--file", "")]
	[InlineData("--other", "a.pptx")]
	[InlineData("--file", "a.pptx", "more")]
	public async Task Render_WrongArguments_ExitsWithTwo(params string[] args)
	{
		var process = Start(["render", .. args]);

		var error = await process.StandardError.ReadToEndAsync().WaitAsync(Guard);

		(await ExitAsync(process)).Should().Be(2);
		error.Should().NotBeEmpty();
	}

	/// <summary>The wanted slides are drawn, and <c>close</c> ends the renderer.</summary>
	[Fact]
	public async Task Need_TwoSlides_DrawnAndClosed()
	{
		var renderer = Render(_file);

		await SendAsync(renderer, """{"type":"need","slides":[1,2],"first":true}""");
		var answers = new[] { await ReadAsync(renderer), await ReadAsync(renderer) };
		await SendAsync(renderer, """{"type":"close"}""");

		(await ExitAsync(renderer)).Should().Be(0);
		answers.Select(answer => answer.GetProperty("type").GetString()).Should().Equal("drawn", "drawn");
		answers.Select(answer => answer.GetProperty("slide").GetInt32()).Should().BeEquivalentTo([1, 2]);
		answers.Should().OnlyContain(answer => File.Exists(answer.GetProperty("path").GetString()));
		Temporaries().Should().BeEmpty();
	}

	/// <summary>A stored picture is answered without opening the file, which another program may hold by then.</summary>
	[Fact]
	public async Task Need_StoredPicture_AnsweredWhileTheFileIsHeld()
	{
		const string need = """{"type":"need","slides":[1],"first":true}""";
		var first = Render(_file);
		await SendAsync(first, need);
		var drawn = (await ReadAsync(first)).GetProperty("path").GetString();

		await using var held = new FileStream(_file, FileMode.Open, FileAccess.Read, FileShare.None);
		var second = Render(_file);
		await SendAsync(second, need);

		(await ReadAsync(second)).GetProperty("path").GetString().Should().Be(drawn);
	}

	/// <summary>The end of stdin while a slide is drawn ends the renderer, which leaves only whole pictures.</summary>
	[Fact]
	public async Task StdinEnds_WhileDrawing_ExitsCleanly()
	{
		Directory.CreateDirectory(Path.Combine(_user, "Settings"));
		await File.WriteAllTextAsync(Path.Combine(_user, "Settings", "UserSettings.json"),
			"""{"Application":{"Preview":{"MaxConcurrentPreviews":1}}}""", TestContext.Current.CancellationToken);
		var renderer = Render(_file);
		await SendAsync(renderer, """{"type":"need","slides":[1,2],"first":true}""");
		await ReadAsync(renderer);

		renderer.StandardInput.Close();

		(await ExitAsync(renderer)).Should().Be(0);
		Temporaries().Should().BeEmpty();
	}

	/// <summary>A line that cannot be read is reported on stderr, and the next one is taken.</summary>
	[Fact]
	public async Task UnreadableLine_Ignored()
	{
		var renderer = Render(_file);

		await SendAsync(renderer, "garbage");
		await SendAsync(renderer, """{"type":"need","slides":[1],"first":true}""");

		(await ReadAsync(renderer)).GetProperty("type").GetString().Should().Be("drawn");
		await SendAsync(renderer, """{"type":"close"}""");
		(await ExitAsync(renderer)).Should().Be(0);
	}

	/// <summary>A file that is held, damaged or missing is one failure without a slide, and code 1.</summary>
	[Theory]
	[InlineData("held", "Template.Locked")]
	[InlineData("damaged", "Template.Corrupt")]
	[InlineData("missing", "Template.NotFound")]
	public async Task Need_UnreadableFile_FailsAndExitsWithOne(string kind, string problem)
	{
		if (kind == "damaged") await File.WriteAllTextAsync(_file, "damaged", TestContext.Current.CancellationToken);
		if (kind == "missing") File.Delete(_file);
		await using var held = kind == "held"
			? new FileStream(_file, FileMode.Open, FileAccess.Read, FileShare.None)
			: null;
		var renderer = Render(_file);

		await SendAsync(renderer, """{"type":"need","slides":[1,2],"first":true}""");
		var answer = await ReadAsync(renderer);

		(await ExitAsync(renderer)).Should().Be(1);
		answer.GetProperty("type").GetString().Should().Be("failed");
		answer.TryGetProperty("slide", out _).Should().BeFalse();
		answer.GetProperty("problem").GetProperty("type").GetString().Should().Be(problem);
		(await renderer.StandardOutput.ReadToEndAsync().WaitAsync(Guard)).Should().BeEmpty();
	}

	/// <summary>A renderer takes no lock: it runs beside a daemon and beside another renderer of the same file.</summary>
	[Fact]
	public async Task Render_BesideADaemonAndARenderer_Draws()
	{
		var pipe = $"sg-test-{Guid.NewGuid():N}";
		var daemon = Start(["--pipe", pipe]);
		daemon.ErrorDataReceived += (_, _) => { };
		daemon.BeginErrorReadLine();
		await using (await DaemonClient.ConnectAsync(pipe, Guard))
		{
			var renderers = new[] { Render(_file), Render(_file) };
			foreach (var renderer in renderers)
				await SendAsync(renderer, """{"type":"need","slides":[1],"first":true}""");

			foreach (var renderer in renderers)
				(await ReadAsync(renderer)).GetProperty("type").GetString().Should().Be("drawn");
		}

		daemon.HasExited.Should().BeFalse();
	}

	private Process Render(string file)
	{
		var renderer = Start(["render", "--file", file]);
		renderer.ErrorDataReceived += (_, _) => { };
		renderer.BeginErrorReadLine();
		return renderer;
	}

	private Process Start(string[] args)
	{
		var host = Environment.GetEnvironmentVariable("DOTNET_HOST_PATH") is { Length: > 0 } path ? path : "dotnet";
		var info = new ProcessStartInfo(host)
		{
			RedirectStandardInput = true,
			RedirectStandardOutput = true,
			RedirectStandardError = true
		};
		info.ArgumentList.Add(Path.Combine(AppContext.BaseDirectory, "SlideFiller.Daemon.dll"));
		foreach (var arg in args) info.ArgumentList.Add(arg);
		info.Environment["SLIDEFILLER_USER_PATH"] = _user;

		var process = Process.Start(info)!;
		_started.Add(process);
		return process;
	}

	private string[] Temporaries()
	{
		return Directory.GetFiles(_user, "*.tmp", SearchOption.AllDirectories);
	}

	private static async Task SendAsync(Process renderer, string line)
	{
		await renderer.StandardInput.WriteLineAsync(line);
		await renderer.StandardInput.FlushAsync();
	}

	private static async Task<JsonElement> ReadAsync(Process renderer)
	{
		var line = await renderer.StandardOutput.ReadLineAsync().WaitAsync(Guard);
		line.Should().NotBeNull();
		return JsonSerializer.Deserialize<JsonElement>(line!);
	}

	private static async Task<int> ExitAsync(Process process)
	{
		await process.WaitForExitAsync().WaitAsync(Guard);
		return process.ExitCode;
	}
}
