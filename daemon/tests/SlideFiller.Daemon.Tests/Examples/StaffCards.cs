/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Daemon.Tests
 * File: StaffCards.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

namespace SlideFiller.Daemon.Tests.Examples;

using System.Threading.Channels;
using SlideFiller.Client;
using SlideFiller.Domain.Workflows.Control;
using SlideFiller.Protocol.Contract;

/// <summary>Makes one card for each person of a workbook, and tells how far it is.</summary>
public sealed class StaffCards : IObserver<object>
{
	private readonly Channel<object> _events = Channel.CreateUnbounded<object>();

	/// <summary>Makes the cards and returns when the run is over.</summary>
	/// <param name="pipe">The pipe of the daemon.</param>
	/// <param name="run">The name of the run, which no other run may have.</param>
	/// <param name="workbook">The absolute path of the workbook.</param>
	/// <param name="template">The absolute path of the template.</param>
	/// <param name="folder">The absolute path of the save folder.</param>
	/// <param name="output">Where to tell what happens.</param>
	/// <exception cref="IOException">The daemon went away before the run was over.</exception>
	public async Task MakeAsync(string pipe, string run, string workbook, string template, string folder,
		TextWriter output)
	{
		await using var client = await DaemonClient.ConnectAsync(pipe);
		client.Disconnected += () => _events.Writer.TryComplete();
		using var subscription = client.Events.Subscribe(this);

		string[] columns = ["Name", "Role", "City", "Email"];
		var request = new GenerationRequest(run, folder, ResultType.Pptx, AllowLocalPaths: false, new Recipe(
		[
			new Mapping(
				[new SheetSource(new WorkbookFile(workbook), "Design")],
				new TemplateSlide(template, 1),
				[.. columns.Select(name => new TextMapping([name], [name]))],
				Images: [],
				FillNotes: false)
		]));

		// What would be made, and what is in the way?
		var check = await client.CheckAsync(request);
		foreach (var worksheet in check.Worksheets)
		{
			await output.WriteLineAsync($"{worksheet.Presentation} {worksheet.Rows} rows");
			foreach (var finding in worksheet.Problems.Concat(worksheet.Warnings))
				await output.WriteLineAsync($"   {finding.Type} {finding.Message}");
		}

		foreach (var problem in check.Problems) await output.WriteLineAsync($"{problem.Type} {problem.Message}");
		if (check.Problems.Count > 0 || check.Worksheets.Any(worksheet => worksheet.Problems.Count > 0))
		{
			await output.WriteLineAsync("not started");
			return;
		}

		await client.RunAsync(request);
		await foreach (var change in _events.Reader.ReadAllAsync())
		{
			if (change is WorksheetChanged { Worksheet: var worksheet } changed && changed.Run == run)
				await output.WriteLineAsync($"{worksheet.Status} {worksheet.Current} of {worksheet.Total}");
			if (change is RunChanged { Run: var info } && info.Name == run
				&& info.Status is Status.Complete or Status.Failed or Status.Cancelled)
			{
				await output.WriteLineAsync($"The run is {info.Status} with {info.Warnings} warnings");
				return;
			}
		}

		throw new IOException("The daemon closed the connection.");
	}

	/// <summary>Keeps an event until the loop reads it: the daemon sends some before it answers.</summary>
	/// <param name="value">The event, one of the records of <c>MessageCatalog.Events</c>.</param>
	public void OnNext(object value)
	{
		_events.Writer.TryWrite(value);
	}

	/// <inheritdoc />
	public void OnError(Exception error)
	{
	}

	/// <inheritdoc />
	public void OnCompleted()
	{
	}
}
