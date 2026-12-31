/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Hosts.Server
 * File: RunBoard.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using System.Collections.Concurrent;
using SlideFiller.Application.Workflows.Models;
using SlideFiller.Domain.Generation.Jobs;
using SlideFiller.Domain.Workflows.Control;
using SlideFiller.Protocol.Contract;
using Told = SlideFiller.Application.Workflows.Messages;
using SlideFiller.Shared;

namespace SlideFiller.Hosts.Server;

/// <summary>Where the worksheets of a run belong: what the runtime does not know about them.</summary>
internal sealed record RunShape(string SaveFolder, string LogPath, IReadOnlyDictionary<string, WorksheetShape> Worksheets);

/// <summary>The template, workbook, worksheet and result of one worksheet.</summary>
internal sealed record WorksheetShape(string Template, string TemplatePath, int Slide, string Workbook, string Name, string Path, string Source, string Presentation);

/// <summary>
///     The tree run, template, workbook, worksheet that clients see, under one revision. It is changed only by the events of the runtime
///     and tells each change to the clients, so what <see cref="List" /> answers holds exactly the events up to its
///     revision.
/// </summary>
/// <param name="shapeOf">Asked once for each run that appears.</param>
/// <param name="send">Queues an event for the clients; called under the lock, so events leave in revision order.</param>
internal sealed class RunBoard(Func<string, RunShape> shapeOf, Action<string, object> send)
{
	// Read without the lock: a command must not wait for the tree. Keys are the names as they are told apart.
	private readonly ConcurrentDictionary<(string Run, string Template, string Workbook, string Worksheet), string> _addresses = new();
	// The rows at work of each worksheet, for a client that connects in between.
	private readonly Dictionary<(string Run, string Template, string Workbook, string Worksheet), Dictionary<int, RowProgressed>> _rows = [];
	private readonly Lock _lock = new();
	private readonly Dictionary<string, RunNode> _runs = new(Naming.Names);
	private long _revision;

	/// <summary>Every run with its tree, the queue first and then the others by age.</summary>
	public RunList List()
	{
		lock (_lock)
		{
			return new RunList(_revision,
			[
				.. _runs.Values.OrderBy(run => run.Row.Order ?? int.MaxValue).ThenBy(run => run.Row.Created).Select(Tree)
			], [.. _rows.Values.SelectMany(rows => rows.Values).OrderBy(row => row.Row)]);
		}
	}

	/// <summary>Keeps a row at work for <see cref="List" /> until it is done, and tells the clients of it.</summary>
	/// <param name="row">What happens to the row.</param>
	public void Apply(RowProgressed row)
	{
		lock (_lock)
		{
			var address = Address(row.Run, row.Template, row.Workbook, row.Worksheet);
			if (!_rows.TryGetValue(address, out var rows)) _rows[address] = rows = [];
			if (row.Status == RowStatus.Done) rows.Remove(row.Row);
			else rows[row.Row] = row;
			send("run.row.progressed", row);
		}
	}

	/// <summary>Returns the job of a worksheet, <see langword="null" /> when the run has no such one.</summary>
	public string? Find(WorksheetRef worksheet)
	{
		return _addresses.GetValueOrDefault(Address(worksheet.Run, worksheet.Template, worksheet.Workbook, worksheet.Worksheet));
	}

	private static (string, string, string, string) Address(string run, string template, string workbook,
		string worksheet)
	{
		return (Naming.Key(run), Naming.Key(template), Naming.Key(workbook), Naming.Key(worksheet));
	}

	/// <summary>Takes a change of the runs from the runtime; events of other kinds are ignored.</summary>
	public void Apply(Told.Event @event)
	{
		lock (_lock)
		{
			var time = @event.Timestamp;
			switch (@event)
			{
				case Told.WorkflowAdded added:
					Add(added.Workflow, time);
					break;
				case Told.WorkflowChanged changed when _runs.TryGetValue(changed.Workflow.Name, out var run):
					run.Row = Row(changed.Workflow, run.Row.SaveFolder, run.Row.LogPath);
					send("run.changed", new RunChanged(++_revision, run.Row, time));
					break;
				case Told.WorkflowDeleted deleted when _runs.Remove(deleted.Workflow, out var run):
					foreach (var template in run.Templates)
					foreach (var book in template.Books)
					foreach (var sheet in book.Worksheets)
						Forget(Address(run.Row.Name, template.Row.Name, book.Row.Name, sheet.Row.Name));
					send("run.deleted", new RunDeleted(++_revision, run.Row.Name, time));
					break;
				case Told.WorkflowsReordered reordered:
					Reorder(reordered.Workflows, time);
					break;
				case Told.JobChanged changed
					when _runs.TryGetValue(changed.Workflow, out var run):
					Change(run, changed.Job, time);
					break;
				case Told.JobDeleted deleted
					when _runs.TryGetValue(deleted.Workflow, out var run):
					Delete(run, deleted.Job, time);
					break;
				case Told.JobsReordered reordered
					when _runs.TryGetValue(reordered.Workflow, out var run):
					Reorder(run, reordered.Jobs, time);
					break;
			}
		}
	}

	private void Forget((string, string, string, string) address)
	{
		_addresses.TryRemove(address, out _);
		_rows.Remove(address);
	}

	private void Add(WorkflowView view, DateTimeOffset time)
	{
		var shape = shapeOf(view.Name);
		var run = new RunNode { Row = Row(view, shape.SaveFolder, shape.LogPath) };
		foreach (var job in view.Jobs)
		{
			var shaped = shape.Worksheets[job.Name];
			var template = run.Templates.Find(t => t.Row.Name == shaped.Template);
			if (template is null)
				run.Templates.Add(template = new TemplateNode
				{
					Row = new TemplateInfo(shaped.Template, shaped.TemplatePath, shaped.Slide, default, 0)
				});
			var book = template.Books.Find(b => b.Row.Name == shaped.Workbook);
			if (book is null)
				template.Books.Add(book = new Book { Row = new WorkbookInfo(shaped.Workbook, shaped.Path, default, 0) });
			var sheet = new Sheet(template, book, Wire(job, shaped.Name, shaped.Source, shaped.Presentation));
			book.Worksheets.Add(sheet);
			run.Worksheets.Add(job.Name, sheet);
			book.Tally.Add(sheet.Row);
			template.Tally.Add(sheet.Row);
			_addresses[Address(run.Row.Name, shaped.Template, shaped.Workbook, shaped.Name)] = job.Name;
		}

		foreach (var template in run.Templates)
		{
			foreach (var book in template.Books) book.Row = Summed(book);
			template.Row = Summed(template);
		}

		_runs[run.Row.Name] = run;
		send("run.added", new RunAdded(++_revision, Tree(run), time));
	}

	private void Change(RunNode run, JobView view, DateTimeOffset time)
	{
		if (!run.Worksheets.TryGetValue(view.Name, out var sheet)) return;

		var (template, book, old) = (sheet.Template, sheet.Book, sheet.Row);
		var row = sheet.Row = Wire(view, old.Name, old.Source, old.Presentation);
		book.Tally.Replace(old, row);
		template.Tally.Replace(old, row);
		if (view.Status != Status.Running)
			_rows.Remove(Address(run.Row.Name, template.Row.Name, book.Row.Name, row.Name));
		send("run.worksheet.changed",
			new WorksheetChanged(++_revision, run.Row.Name, template.Row.Name, book.Row.Name, row, time));
		Sum(run, template, book, time);
	}

	private void Delete(RunNode run, string job, DateTimeOffset time)
	{
		if (!run.Worksheets.Remove(job, out var sheet)) return;

		var (template, book, name) = (sheet.Template, sheet.Book, sheet.Row.Name);
		book.Worksheets.Remove(sheet);
		book.Tally.Remove(sheet.Row);
		template.Tally.Remove(sheet.Row);
		Forget(Address(run.Row.Name, template.Row.Name, book.Row.Name, name));
		send("run.worksheet.deleted",
			new WorksheetDeleted(++_revision, run.Row.Name, template.Row.Name, book.Row.Name, name, time));
		if (book.Worksheets.Count > 0)
		{
			Sum(run, template, book, time);
			return;
		}

		template.Books.Remove(book);
		send("run.workbook.deleted",
			new WorkbookDeleted(++_revision, run.Row.Name, template.Row.Name, book.Row.Name, time));
		if (template.Books.Count > 0)
		{
			Sum(run, template, time);
			return;
		}

		run.Templates.Remove(template);
		send("run.template.deleted", new TemplateDeleted(++_revision, run.Row.Name, template.Row.Name, time));
	}

	private void Sum(RunNode run, TemplateNode template, Book book, DateTimeOffset time)
	{
		var row = Summed(book);
		if (row != book.Row)
		{
			book.Row = row;
			send("run.workbook.changed",
				new WorkbookChanged(++_revision, run.Row.Name, template.Row.Name, row, time));
		}

		Sum(run, template, time);
	}

	private void Sum(RunNode run, TemplateNode template, DateTimeOffset time)
	{
		var row = Summed(template);
		if (row == template.Row) return;

		template.Row = row;
		send("run.template.changed", new TemplateChanged(++_revision, run.Row.Name, row, time));
	}

	// A client gives the listed items their position in the list as order, so the tree does the same.
	private void Reorder(IReadOnlyList<string> ids, DateTimeOffset time)
	{
		for (var i = 0; i < ids.Count; i++)
			if (_runs.TryGetValue(ids[i], out var run))
				run.Row = run.Row with { Order = i + 1 };
		send("run.reordered", new RunsReordered(++_revision, ids, time));
	}

	private void Reorder(RunNode run, IReadOnlyList<string> jobs, DateTimeOffset time)
	{
		var named = new List<WorksheetName>(jobs.Count);
		foreach (var (at, job) in jobs.Index())
		{
			var sheet = run.Worksheets[job];
			sheet.Row = sheet.Row with { Order = at + 1 };
			named.Add(new WorksheetName(sheet.Template.Row.Name, sheet.Book.Row.Name, sheet.Row.Name));
		}

		send("run.worksheet.reordered",
			new WorksheetsReordered(++_revision, run.Row.Name, named, time));
	}

	private static WorkbookInfo Summed(Book book)
	{
		return book.Row with
		{
			Status = book.Tally.Status,
			Warnings = book.Tally.Warnings
		};
	}

	private static TemplateInfo Summed(TemplateNode template)
	{
		return template.Row with
		{
			Status = template.Tally.Status,
			Warnings = template.Tally.Warnings
		};
	}

	private static Run Tree(RunNode run)
	{
		var row = run.Row;
		return new Run(row.Name, row.Status, row.Order, row.Created, row.Finished, row.SaveFolder,
			row.LogPath, row.Warnings,
			[
				.. run.Templates.Select(template => new Template(template.Row.Name, template.Row.Path,
					template.Row.Slide, template.Row.Status, template.Row.Warnings,
					[
						.. template.Books.Select(book => new Workbook(book.Row.Name, book.Row.Path, book.Row.Status,
							book.Row.Warnings,
							[.. book.Worksheets.Select(sheet => sheet.Row).OrderBy(sheet => sheet.Order ?? int.MaxValue)]))
					]))
			]);
	}

	private static RunInfo Row(WorkflowView view, string saveFolder, string logPath)
	{
		return new RunInfo(view.Name, view.Status, (int?)view.Order, view.Created,
			view.Finished, saveFolder, logPath, view.Warnings);
	}

	private static Worksheet Wire(JobView view, string name, string source, string presentation)
	{
		return new Worksheet(name, source, presentation, view.Status, (int?)view.Order, view.Current, view.Total,
			view.Warnings, view.Finished, view.Error is null ? null : ProblemNames.ToWire(view.Error));
	}

	private sealed class RunNode
	{
		public required RunInfo Row { get; set; }

		public List<TemplateNode> Templates { get; } = [];

		public Dictionary<string, Sheet> Worksheets { get; } = [];
	}

	private sealed class TemplateNode
	{
		public required TemplateInfo Row { get; set; }

		public List<Book> Books { get; } = [];

		public Tally Tally { get; } = new();
	}

	private sealed class Book
	{
		public required WorkbookInfo Row { get; set; }

		public List<Sheet> Worksheets { get; } = [];

		public Tally Tally { get; } = new();
	}

	private sealed class Sheet(TemplateNode template, Book book, Worksheet row)
	{
		public TemplateNode Template => template;

		public Book Book => book;

		public Worksheet Row { get; set; } = row;
	}

	// The sums of a group, kept up to date: adding them up again for each change is quadratic when a whole run changes.
	private sealed class Tally
	{
		private readonly Dictionary<Status, int> _statuses = [];

		public int Warnings { get; private set; }

		public Status Status => _statuses.Where(pair => pair.Value > 0).Select(pair => pair.Key).Combine();

		public void Add(Worksheet row)
		{
			Count(row, 1);
		}

		public void Remove(Worksheet row)
		{
			Count(row, -1);
		}

		public void Replace(Worksheet old, Worksheet row)
		{
			Remove(old);
			Add(row);
		}

		private void Count(Worksheet row, int by)
		{
			_statuses[row.Status] = _statuses.GetValueOrDefault(row.Status) + by;
			Warnings += by * row.Warnings;
		}
	}
}
