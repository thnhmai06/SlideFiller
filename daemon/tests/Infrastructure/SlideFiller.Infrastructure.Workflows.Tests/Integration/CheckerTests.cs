/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Workflows.Tests
 * File: CheckerTests.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using DocumentFormat.OpenXml.Packaging;
using FluentAssertions;
using SlideFiller.Application.Documents.Ports;
using SlideFiller.Application.Generation.Models;
using SlideFiller.Application.Generation.Services;
using SlideFiller.Application.Storage.Ports;
using SlideFiller.Domain.Documents.Presentations;
using SlideFiller.Domain.Documents.Workbooks;
using SlideFiller.Domain.Generation.Jobs;
using SlideFiller.Domain.Generation.Pictures;
using SlideFiller.Domain.Generation.Recipes;
using SlideFiller.Infrastructure.Documents.Tests.Integration;
using SlideFiller.Shared;
using Xunit;

namespace SlideFiller.Infrastructure.Workflows.Tests.Integration;

/// <summary>Tests of checking a request against real workbooks, presentations and folders.</summary>
public sealed class CheckerTests : IAsyncDisposable
{
	private readonly CheckFiles _files = new();
	private readonly WorkflowTestHarness _harness = new();

	private static CancellationToken Ct => TestContext.Current.CancellationToken;

	/// <inheritdoc />
	public async ValueTask DisposeAsync()
	{
		await _harness.DisposeAsync();
		_files.Dispose();
	}

	private Task<IReadOnlyList<CheckedWorksheet>> CheckAsync(params Mapping[] mappings)
	{
		return CheckAsync(_files.Request(mappings));
	}

	private async Task<IReadOnlyList<CheckedWorksheet>> CheckAsync(GenerationRequest request)
	{
		return (await _harness.Service<IChecker>().CheckAsync(request, Ct)).Worksheets;
	}

	private async Task<CheckedWorksheet> CheckOneAsync(WorksheetSource source)
	{
		return (await CheckAsync(_files.Map(source))).Should().ContainSingle().Subject;
	}

	/// <summary>Each chosen worksheet gives an item, in recipe order, and nothing is created.</summary>
	[Fact]
	public async Task CheckAsync_GoodRequest_ListsOutputsAndCreatesNothing()
	{
		var book = _files.Workbook("book.xlsx", ("B", 2), ("A", 5));
		var before = Directory.GetFileSystemEntries(_files.Root);

		var sheets = await CheckAsync(_files.Map(CheckFiles.Source(book, "B"),
			CheckFiles.Source(book, "A", new IndexRangeFilter(2, 4))));

		sheets.Select(job => (job.Workbook, job.Worksheet, job.Rows))
			.Should().Equal((book, "B", 2), (book, "A", 3));
		sheets.Select(job => job.Presentation).Should().Equal(Path.Combine(_files.Output, "Template", "book", "B.pptx"),
			Path.Combine(_files.Output, "Template", "book", "A.pptx"));
		sheets.SelectMany(job => job.Problems.Concat(job.Warnings)).Should().BeEmpty();
		Directory.GetFileSystemEntries(_files.Root).Should().BeEquivalentTo(before);
	}

	/// <summary>A slide show is written as <c>.ppsx</c>.</summary>
	[Fact]
	public async Task CheckAsync_SlideShow_NamesPpsx()
	{
		var book = _files.Workbook("book.xlsx", ("A", 1));

		var sheets = await CheckAsync(_files.Request(_files.Map(CheckFiles.Source(book, "A"))) with
		{
			PresentationType = ResultType.Ppsx
		});

		sheets.Single().Presentation.Should().EndWith("A.ppsx");
	}

	/// <summary>A workbook that cannot be opened blocks, and its records are unknown.</summary>
	[Fact]
	public async Task CheckAsync_UnusableWorkbook_ReportsWhy()
	{
		var missing = Path.Combine(_files.Root, "none.xlsx");
		var corrupt = _files.Write("corrupt.xlsx", "not a workbook");
		var secret = _files.Copy("formats/People-protected.xlsx");
		var locked = _files.Workbook("locked.xlsx", ("A", 1));
		using var held = new FileStream(locked, FileMode.Open, FileAccess.ReadWrite, FileShare.None);

		var sheets = await CheckAsync(_files.Map(CheckFiles.Source(missing, "A"), CheckFiles.Source(corrupt, "A"),
			CheckFiles.Source(secret, "A"), CheckFiles.Source(secret, "A", password: "wrong"),
			CheckFiles.Source(locked, "A")));

		sheets.Select(job => job.Rows).Should().AllSatisfy(records => records.Should().BeNull());
		sheets.Select(job => job.Problems.Should().ContainSingle().Subject).Should().Equal(
			new WorkbookProblem.NotFound(missing), new WorkbookProblem.Corrupt(corrupt),
			new WorkbookProblem.PasswordRequired(secret), new WorkbookProblem.WrongPassword(secret),
			new WorkbookProblem.Locked(locked));
	}

	/// <summary>A missing worksheet and a filter that makes no sense block.</summary>
	[Fact]
	public async Task CheckAsync_BadWorksheet_ReportsEveryProblem()
	{
		var book = _files.Workbook("book.xlsx", ("A", 3));

		var job = await CheckOneAsync(CheckFiles.Source(book, "Gone", new IndexRangeFilter(3, 1)));

		job.Rows.Should().BeNull();
		job.Problems.Should().Equal(new WorksheetProblem.NotFound(book, "Gone"),
			new WorksheetProblem.InvalidRowFilter(book, "Gone"));
	}

	/// <summary>A worksheet without rows beside others warns and makes no file; its workbook keeps the name.</summary>
	[Fact]
	public async Task CheckAsync_OneEmptyWorksheet_WarnsAndMakesNoFile()
	{
		var book = _files.Workbook("book.xlsx", ("A", 0), ("B", 2));
		Directory.CreateDirectory(Path.Combine(_files.Root, "sub"));
		var twin = _files.Workbook(Path.Combine("sub", "book.xlsx"), ("A", 2));

		var sheets = await CheckAsync(_files.Map(CheckFiles.Source(book, "A"), CheckFiles.Source(book, "B"),
			CheckFiles.Source(twin, "A")));

		sheets[0].Problems.Should().BeEmpty();
		sheets[0].Warnings.Should().Equal(new WorksheetProblem.NoRows(book, "A"));
		sheets[0].Rows.Should().Be(0);
		sheets[0].Presentation.Should().Be(Path.Combine(_files.Output, "Template", "book", "A.pptx"));
		sheets[2].Presentation.Should().Be(Path.Combine(_files.Output, "Template", "book (1)", "A.pptx"));
	}

	/// <summary>A workbook none of whose chosen worksheets has a record blocks on each of them.</summary>
	[Fact]
	public async Task CheckAsync_AllWorksheetsEmpty_BlocksTheWorkbook()
	{
		var book = _files.Workbook("book.xlsx", ("A", 0), ("B", 2));

		var sheets = await CheckAsync(_files.Map(CheckFiles.Source(book, "A")),
			_files.Map(CheckFiles.Source(book, "B", new IndexRangeFilter(5, 9))));

		sheets.Should().AllSatisfy(job =>
		{
			job.Problems.Should().Equal(new WorkbookProblem.NoRows(book));
			job.Warnings.Should().BeEmpty();
		});
	}

	/// <summary>A missing worksheet does not count as one without records.</summary>
	[Fact]
	public async Task CheckAsync_EmptyBesideMissingWorksheet_WarnsOnly()
	{
		var book = _files.Workbook("book.xlsx", ("A", 0));

		var sheets = await CheckAsync(_files.Map(CheckFiles.Source(book, "A"), CheckFiles.Source(book, "Gone")));

		sheets[0].Warnings.Should().Equal(new WorksheetProblem.NoRows(book, "A"));
		sheets[0].Problems.Should().BeEmpty();
	}

	/// <summary>A template that cannot be used blocks.</summary>
	[Fact]
	public async Task CheckAsync_UnusableTemplate_ReportsWhy()
	{
		var book = CheckFiles.Source(_files.Workbook("book.xlsx", ("A", 1)), "A");
		var missing = Path.Combine(_files.Root, "none.pptx");
		var corrupt = _files.Write("corrupt.pptx", "not a presentation");
		var secret = Path.Combine(_files.Root, "secret.pptx");
		// An encrypted Office file is told by its container, whatever it was made from.
		File.Copy(_files.Copy("formats/People-protected.xlsx"), secret);
		var locked = _files.Copy("Template.pptx", "locked.pptx");
		using var held = new FileStream(locked, FileMode.Open, FileAccess.ReadWrite, FileShare.None);

		var sheets = await CheckAsync(CheckFiles.Map(missing, 1, book), CheckFiles.Map(corrupt, 1, book),
			CheckFiles.Map(secret, 1, book), CheckFiles.Map(locked, 1, book),
			CheckFiles.Map(_files.Template, 99, book));

		sheets.Select(job => job.Problems.Should().ContainSingle().Subject).Should().Equal(
			new TemplateProblem.NotFound(missing), new TemplateProblem.Corrupt(corrupt),
			new TemplateProblem.PasswordProtected(secret), new TemplateProblem.Locked(locked),
			new TemplateProblem.InvalidSlide(_files.Template, 99));
	}

	/// <summary>A mapping that binds nothing the slide has blocks, whatever else it names.</summary>
	[Fact]
	public async Task CheckAsync_NothingBound_BlocksTheTemplate()
	{
		var mapping = _files.Map(CheckFiles.Source(_files.Workbook("book.xlsx", ("A", 1)), "A")) with
		{
			Texts = [new TextInstruction(new HashSet<string> { "Elsewhere" }, [new ColumnIdentifier("Provider")])],
			Images =
			[
				new ImageInstruction(new HashSet<ShapeIdentifier> { new("Nowhere") }, [],
					new ImageEditInstruction([]))
			]
		};

		var job = (await CheckAsync(mapping)).Single();

		job.Problems.Should().Equal(new TemplateProblem.NothingToReplace(_files.Template, 1));
	}

	/// <summary>A picture bound to a shape of the slide is something to replace.</summary>
	[Fact]
	public async Task CheckAsync_OnlyAShapeBound_HasNoProblem()
	{
		var layouts = _files.Copy("Layouts.pptx");
		var summary = (await _harness.Service<IPresentationService>()
			.SummarizePresentationAsync(new PresentationIdentifier(layouts), Ct)).Require();
		var slide = summary.Slides.First(candidate => candidate.Shapes.Count > 0);
		var mapping = CheckFiles.Map(layouts, slide.Slide,
			CheckFiles.Source(_files.Workbook("book.xlsx", ("A", 1)), "A")) with
		{
			Texts = [],
			Images =
			[
				new ImageInstruction(new HashSet<ShapeIdentifier> { new(slide.Shapes[0].Name) }, [],
					new ImageEditInstruction([]))
			]
		};

		(await CheckAsync(mapping)).Single().Problems.Should().BeEmpty();
	}

	/// <summary>A placeholder found only in the speaker notes counts when they are filled.</summary>
	[Fact]
	public async Task CheckAsync_OnlyANoteBound_CountsWhenNotesAreFilled()
	{
		File.Copy(Path.Combine("fixtures", "data", "Layouts.pptx"), _files.Template, true);
		var request = _files.Request(_files.Map(CheckFiles.Source(_files.Workbook("book.xlsx", ("A", 1)), "A")) with
		{
			Texts = [new TextInstruction(new HashSet<string> { "speech" }, [new ColumnIdentifier("Provider")])]
		});

		(await CheckAsync(request)).Single().Problems.Should()
			.Equal(new TemplateProblem.NothingToReplace(_files.Template, 1));
		(await CheckAsync(request with
			{
				Recipe = new Recipe([request.Recipe.Mappings.Single() with { FillNotes = true }])
			})).Single().Problems.Should().BeEmpty();
	}

	/// <summary>An output that exists warns; one that is also an input of any item blocks.</summary>
	[Fact]
	public async Task CheckAsync_ExistingOutputAndInput_ReportsBoth()
	{
		var book = _files.Workbook("book.xlsx", ("A", 1));
		var output = Path.Combine(_files.Output, "Template", "book", "A.pptx");
		Directory.CreateDirectory(Path.GetDirectoryName(output)!);
		File.Copy(_files.Template, output);

		var sheets = await CheckAsync(_files.Map(CheckFiles.Source(book, "A")),
			CheckFiles.Map(output, 1, CheckFiles.Source(_files.Workbook("other.xlsx", ("A", 1)), "A")));

		sheets[0].Problems.Should().Equal(new PresentationProblem.OverwritesInput(output));
		sheets[0].Warnings.Should().Equal(new PresentationProblem.WillOverwrite(output));
		sheets[1].Problems.Should().BeEmpty();
	}

	/// <summary>A missing fallback picture warns on every item of its mapping.</summary>
	[Fact]
	public async Task CheckAsync_MissingFallback_WarnsOnEveryItemOfTheMapping()
	{
		var book = _files.Workbook("book.xlsx", ("A", 1), ("B", 1));
		var fallback = Path.Combine(_files.Root, "none.png");
		var mapping = _files.Map(CheckFiles.Source(book, "A"), CheckFiles.Source(book, "B")) with
		{
			Images =
			[
				new ImageInstruction(new HashSet<ShapeIdentifier> { new("Photo") }, [], new ImageEditInstruction([]),
					fallback)
			]
		};

		var sheets = await CheckAsync(mapping);

		sheets.Should().HaveCount(2).And.AllSatisfy(job =>
		{
			job.Problems.Should().BeEmpty();
			job.Warnings.Should().Equal(new TemplateProblem.ShapeNotFound(_files.Template, 1, "Photo"),
				new FallbackNotFound(fallback));
		});
	}

	/// <summary>
	///     A worksheet used twice is numbered; a file already on disk is replaced, never passed over.
	/// </summary>
	[Fact]
	public async Task CheckAsync_SharedNames_NumbersTheLaterOnes()
	{
		var book = _files.Workbook("book.xlsx", ("A", 1));
		Directory.CreateDirectory(Path.Combine(_files.Output, "Template", "book"));
		File.Copy(_files.Template, Path.Combine(_files.Output, "Template", "book", "A (1).pptx"));

		var sheets = await CheckAsync(_files.Map(CheckFiles.Source(book, "A"), CheckFiles.Source(book, "A")));

		sheets.Select(job => Path.GetFileName(job.Presentation)).Should().Equal("A.pptx", "A (1).pptx");
		sheets[1].Warnings.OfType<PresentationProblem.WillOverwrite>().Should().ContainSingle();
	}

	/// <summary>A file where the folder should be, a relative folder and an invalid one cannot be written to.</summary>
	[Theory]
	[InlineData("file")]
	[InlineData("relative")]
	[InlineData("invalid")]
	public async Task CheckAsync_UnusableFolder_Blocks(string kind)
	{
		var folder = kind switch
		{
			"file" => Path.Combine(_files.Write("taken", "x"), "sub"),
			"relative" => "relative-out",
			_ => Path.Combine(_files.Root, "a\0b")
		};
		var request = _files.Request(_files.Map(CheckFiles.Source(_files.Workbook("book.xlsx", ("A", 1)), "A")))
			with
			{
				SaveFolder = folder
			};

		var job = (await CheckAsync(request)).Single();

		job.Problems.Should().Equal(new PresentationProblem.FolderNotWritable(Path.GetDirectoryName(job.Presentation)!));
	}

	/// <summary>A folder without write permission blocks, whether the output folder exists or not.</summary>
	[Fact]
	public async Task CheckAsync_ReadOnlyFolder_Blocks()
	{
		// Permissions of this kind do not exist on Windows and do not stop root.
		if (OperatingSystem.IsWindows() || Environment.IsPrivilegedProcess) return;

		var locked = Directory.CreateDirectory(Path.Combine(_files.Root, "locked")).FullName;
		var request = _files.Request(_files.Map(CheckFiles.Source(_files.Workbook("book.xlsx", ("A", 1)), "A")))
			with
			{
				SaveFolder = locked
			};
		File.SetUnixFileMode(locked, UnixFileMode.UserRead | UnixFileMode.UserExecute);
		try
		{
			(await CheckAsync(request)).Single().Problems.Should().ContainSingle()
				.Which.Should().BeOfType<PresentationProblem.FolderNotWritable>();
		}
		finally
		{
			File.SetUnixFileMode(locked, UnixFileMode.UserRead | UnixFileMode.UserWrite | UnixFileMode.UserExecute);
		}
	}

	/// <summary>Findings of the workbook, the template, the output and the pictures are all reported together.</summary>
	[Fact]
	public async Task CheckAsync_SeveralFindings_ReportsAll()
	{
		var missingBook = Path.Combine(_files.Root, "none.xlsx");
		var missingTemplate = Path.Combine(_files.Root, "none.pptx");
		var taken = _files.Write("taken", "x");
		var request = _files.Request(CheckFiles.Map(missingTemplate, 1, CheckFiles.Source(missingBook, "A")))
			with
			{
				SaveFolder = taken
			};

		var job = (await CheckAsync(request)).Single();

		job.Problems.Should().Equal(new WorkbookProblem.NotFound(missingBook),
			new TemplateProblem.NotFound(missingTemplate),
			new PresentationProblem.FolderNotWritable(Path.Combine(taken, "none", "none")));
	}

	/// <summary>Two slides of one file are two templates, each called with its number, with its own workbook names.</summary>
	[Fact]
	public async Task CheckAsync_TwoSlidesOfOneFile_NamesEachWithItsSlide()
	{
		var book = _files.Workbook("book.xlsx", ("A", 1));

		var sheets = await CheckAsync(_files.Map(CheckFiles.Source(book, "A")),
			CheckFiles.Map(_files.Template, 2, CheckFiles.Source(book, "A")));

		sheets.Select(job => job.Presentation).Should().Equal(
			Path.Combine(_files.Output, "Template - slide 1", "book", "A.pptx"),
			Path.Combine(_files.Output, "Template - slide 2", "book", "A.pptx"));
	}

	/// <summary>Two template files with one name are told apart by a number.</summary>
	[Fact]
	public async Task CheckAsync_TwoTemplateFilesOfOneName_NumbersTheLaterOne()
	{
		Directory.CreateDirectory(Path.Combine(_files.Root, "sub"));
		var twin = _files.Copy("Template.pptx", Path.Combine("sub", "Template.pptx"));
		var book = _files.Workbook("book.xlsx", ("A", 1));

		var sheets = await CheckAsync(_files.Map(CheckFiles.Source(book, "A")),
			CheckFiles.Map(twin, 1, CheckFiles.Source(book, "A")));

		sheets.Select(job => job.Presentation).Should().Equal(
			Path.Combine(_files.Output, "Template", "book", "A.pptx"),
			Path.Combine(_files.Output, "Template (1)", "book", "A.pptx"));
	}

	/// <summary>A slide in two mappings blocks the whole run.</summary>
	[Fact]
	public async Task CheckAsync_RepeatedSlide_BlocksTheRun()
	{
		var book = _files.Workbook("book.xlsx", ("A", 1), ("B", 1));

		var result = await _harness.Service<IChecker>().CheckAsync(_files.Request(
			_files.Map(CheckFiles.Source(book, "A")), _files.Map(CheckFiles.Source(book, "B"))), Ct);

		result.Problems.Should().Equal(new GenerationProblem.TemplateRepeated(_files.Template, 1));
	}

	/// <summary>Whether a workbook has no rows at all is judged under each template on its own.</summary>
	[Fact]
	public async Task CheckAsync_WorkbookEmptyUnderOneTemplate_BlocksThatOneOnly()
	{
		var other = _files.Copy("Template.pptx", "Other.pptx");
		var book = _files.Workbook("book.xlsx", ("A", 0), ("B", 1));

		var sheets = await CheckAsync(_files.Map(CheckFiles.Source(book, "A")),
			CheckFiles.Map(other, 1, CheckFiles.Source(book, "B")));

		sheets[0].Problems.Should().Equal(new WorkbookProblem.NoRows(book));
		sheets[1].Problems.Should().BeEmpty();
	}

	/// <summary>A file named by several worksheets and mappings is opened once.</summary>
	[Fact]
	public async Task CheckAsync_SharedFiles_OpensEachOnce()
	{
		var book = _files.Workbook("book.xlsx", ("A", 1), ("B", 1));
		var workbooks = new CountingWorkbooks(_harness.Service<IWorkbookService>());
		var presentations = new CountingPresentations(_harness.Service<IPresentationService>());
		var checker = new Checker(_harness.Runtime, workbooks, presentations, _harness.Service<IFileStore>());

		await checker.CheckAsync(_files.Request(_files.Map(CheckFiles.Source(book, "A")),
			_files.Map(CheckFiles.Source(book, "B"), CheckFiles.Source(book, "A"))), Ct);

		workbooks.Opened.Should().Be(1);
		presentations.Opened.Should().Be(1);
	}

	private sealed class CountingWorkbooks(IWorkbookService inner) : IWorkbookService
	{
		private int _opened;

		public int Opened => _opened;

		public Task<Result<Workbook>> OpenWorkbookAsync(WorkbookIdentifier identifier, CancellationToken ct = default)
		{
			Interlocked.Increment(ref _opened);
			return inner.OpenWorkbookAsync(identifier, ct);
		}

		public Task<Result<WorkbookSummary>> SummarizeWorkbookAsync(WorkbookIdentifier identifier,
			CancellationToken ct = default)
		{
			throw new NotSupportedException();
		}

		public Task<Result<RowPreview>> PreviewRowsAsync(WorkbookIdentifier identifier, string worksheet,
			RowFilter filter, CancellationToken ct = default)
		{
			throw new NotSupportedException();
		}
	}

	private sealed class CountingPresentations(IPresentationService inner) : IPresentationService
	{
		private int _opened;

		public int Opened => _opened;

		public Task<Result<Presentation>> OpenPresentationAsync(PresentationIdentifier identifier,
			CancellationToken ct = default)
		{
			throw new NotSupportedException();
		}

		public Task<Result<ReadOnlyPresentation>> OpenPresentationReadOnlyAsync(PresentationIdentifier identifier,
			CancellationToken ct = default)
		{
			throw new NotSupportedException();
		}

		public Task<Result<ITemplateSample>> SampleTemplateAsync(PresentationIdentifier identifier,
			IReadOnlyCollection<int> slides, CancellationToken ct = default)
		{
			throw new NotSupportedException();
		}

		public Task<Result<PresentationSummary>> SummarizePresentationAsync(PresentationIdentifier identifier,
			CancellationToken ct = default)
		{
			Interlocked.Increment(ref _opened);
			return inner.SummarizePresentationAsync(identifier, ct);
		}
	}
}
