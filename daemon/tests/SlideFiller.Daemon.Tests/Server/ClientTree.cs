/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Daemon.Tests
 * File: ClientTree.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Text.Json;
using SlideFiller.Protocol.Contract;

namespace SlideFiller.Daemon.Tests.Server;

/// <summary>The runs as a client keeps them: a list that was read, with the events after it applied.</summary>
internal sealed class ClientTree
{
	private readonly Dictionary<string, Run> _runs = [];

	public ClientTree()
	{
	}

	public ClientTree(RunList list)
	{
		Revision = list.Revision;
		foreach (var run in list.Runs) _runs.Add(run.Name, run);
	}

	public long Revision { get; private set; }

	/// <summary>Applies an event of the runs; one the tree already holds is dropped.</summary>
	public void Apply(object @event)
	{
		if (@event.GetType().GetProperty("Revision")?.GetValue(@event) is not long revision || revision <= Revision)
			return;

		Revision = revision;
		switch (@event)
		{
			case RunAdded e:
				_runs[e.Run.Name] = e.Run;
				break;
			case RunChanged { Run: var row }:
				_runs[row.Name] = new Run(row.Name, row.Status, row.Order, row.Created, row.Finished,
					row.SaveFolder, row.LogPath, row.Warnings, _runs[row.Name].Templates);
				break;
			case RunDeleted e:
				_runs.Remove(e.Run);
				break;
			case RunsReordered e:
				for (var i = 0; i < e.Runs.Count; i++)
					_runs[e.Runs[i]] = _runs[e.Runs[i]] with { Order = i + 1 };
				break;
			case TemplateChanged { Template: var row } e:
				EditTemplate(e.Run, row.Name, template => new Template(row.Name, row.Path, row.Slide, row.Status,
					row.Warnings, template.Workbooks));
				break;
			case TemplateDeleted e:
				_runs[e.Run] = _runs[e.Run] with
				{
					Templates = [.. _runs[e.Run].Templates.Where(template => template.Name != e.Template)]
				};
				break;
			case WorkbookChanged { Workbook: var row } e:
				Edit(e.Run, e.Template, row.Name,
					book => new Workbook(row.Name, row.Path, row.Status, row.Warnings, book.Worksheets));
				break;
			case WorkbookDeleted e:
				EditTemplate(e.Run, e.Template, template => template with
				{
					Workbooks = [.. template.Workbooks.Where(book => book.Name != e.Workbook)]
				});
				break;
			case WorksheetChanged e:
				Edit(e.Run, e.Template, e.Workbook,
					book => book with { Worksheets = [.. book.Worksheets.Select(job => job.Name == e.Worksheet.Name ? e.Worksheet : job)] });
				break;
			case WorksheetDeleted e:
				Edit(e.Run, e.Template, e.Workbook,
					book => book with { Worksheets = [.. book.Worksheets.Where(job => job.Name != e.Worksheet)] });
				break;
			case WorksheetsReordered e:
				_runs[e.Run] = _runs[e.Run] with
				{
					Templates =
					[
						.. _runs[e.Run].Templates.Select(template => template with
						{
							Workbooks =
							[
								.. template.Workbooks.Select(book => book with
								{
									Worksheets =
									[
										.. book.Worksheets.Select(job => e.Worksheets.Index()
											.FirstOrDefault(i => i.Item == new WorksheetName(template.Name, book.Name, job.Name)) is { Item: not null } found
											? job with { Order = found.Index + 1 }
											: job)
									]
								})
							]
						})
					]
				};
				break;
		}
	}

	/// <summary>The tree as text, so that two can be compared; the order of lists does not count.</summary>
	public override string ToString()
	{
		return JsonSerializer.Serialize(_runs.Values.OrderBy(run => run.Name, StringComparer.Ordinal).Select(run => run with
		{
			Templates =
			[
				.. run.Templates.OrderBy(template => template.Name, StringComparer.Ordinal).Select(template => template with
				{
					Workbooks =
					[
						.. template.Workbooks.OrderBy(book => book.Name, StringComparer.Ordinal)
							.Select(book => book with { Worksheets = [.. book.Worksheets.OrderBy(job => job.Name, StringComparer.Ordinal)] })
					]
				})
			]
		}), ProtocolJson.Options);
	}

	private void EditTemplate(string run, string template, Func<Template, Template> edit)
	{
		_runs[run] = _runs[run] with
		{
			Templates = [.. _runs[run].Templates.Select(item => item.Name == template ? edit(item) : item)]
		};
	}

	private void Edit(string run, string template, string workbook, Func<Workbook, Workbook> edit)
	{
		EditTemplate(run, template, item => item with
		{
			Workbooks = [.. item.Workbooks.Select(book => book.Name == workbook ? edit(book) : book)]
		});
	}
}
