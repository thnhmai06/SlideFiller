/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Hosts.Renderer
 * File: RendererHost.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Text;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using SlideFiller.Application.Renderer;
using SlideFiller.Application.Renderer.Models;
using SlideFiller.Application.Renderer.Services;
using SlideFiller.Infrastructure.Renderer;
using SlideFiller.Infrastructure.Settings;
using SlideFiller.Protocol.Contract;

namespace SlideFiller.Hosts.Renderer;

/// <summary>The way into the slide renderer: the app writes what it wants to stdin and reads the pictures from stdout.</summary>
public static class RendererHost
{
	/// <summary>Draws the slides of one presentation until it is told to close or stdin ends.</summary>
	/// <param name="args"><c>--file</c> and the presentation file.</param>
	/// <returns>0, 1 when the file cannot be opened, or 2 for wrong arguments.</returns>
	public static async Task<int> RunAsync(string[] args)
	{
		if (args is not ["--file", var file] || string.IsNullOrWhiteSpace(file))
		{
			await Console.Error.WriteLineAsync("Usage: render --file <pptx>").ConfigureAwait(false);
			return 2;
		}

		var encoding = new UTF8Encoding(false);
		var input = new StreamReader(Console.OpenStandardInput(), encoding);
		await using var output = new StreamWriter(Console.OpenStandardOutput(), encoding)
			{ AutoFlush = true, NewLine = "\n" };
		// Only the answers go to stdout, whatever a library writes to the console.
		Console.SetOut(Console.Error);

		var services = new ServiceCollection()
			.AddLogging(logging => logging.AddConsole(console => console.LogToStandardErrorThreshold = LogLevel.Trace))
			.AddSettingsReader()
			.AddRendererServices(file)
			.AddRendererApplication();
		await using var provider = services.BuildServiceProvider();
		var queue = provider.GetRequiredService<SlideQueue>();

		// Reading stdin blocks its thread, so it has one of its own that ends with the process.
		new Thread(() => Read(input, queue)) { IsBackground = true }.Start();

		var code = 0;
		await foreach (var answer in queue.Answers.ReadAllAsync().ConfigureAwait(false))
		{
			if (answer.Slide is null) code = 1;
			await output.WriteLineAsync(JsonSerializer.Serialize(Reply(answer), ProtocolJson.Options))
				.ConfigureAwait(false);
		}

		return code;
	}

	private static RendererReply Reply(SlideAnswer answer)
	{
		return answer.Picture.TryGet(out var picture, out var problem)
			? new SlideDrawn(answer.Slide!.Value, picture)
			: new SlideFailed(ProblemNames.ToWire(problem)) { Slide = answer.Slide };
	}

	private static void Read(StreamReader input, SlideQueue queue)
	{
		try
		{
			while (input.ReadLine() is { } line)
				try
				{
					switch (JsonSerializer.Deserialize<RendererCommand>(line, ProtocolJson.Options)
					        ?? throw new JsonException("The line holds no command."))
					{
						case NeedSlides need:
							queue.Need(need.Slides, need.First);
							break;
						case DropSlides drop:
							queue.Drop(drop.Slides);
							break;
						case CloseRenderer:
							return;
					}
				}
				catch (Exception ex) when (ex is JsonException or NotSupportedException)
				{
					Console.Error.WriteLine($"A line that cannot be read: {ex.Message}");
				}
		}
		finally
		{
			queue.Dispose();
		}
	}
}
