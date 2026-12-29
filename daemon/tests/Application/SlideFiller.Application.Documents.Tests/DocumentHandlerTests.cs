/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Application.Documents.Tests
 * File: DocumentHandlerTests.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using FluentAssertions;
using NSubstitute;
using SlideFiller.Application.Documents.Handlers;
using SlideFiller.Application.Documents.Messages;
using SlideFiller.Application.Documents.Ports;
using SlideFiller.Domain.Documents.Presentations;
using SlideFiller.Domain.Documents.Workbooks;
using SlideFiller.Shared;
using Xunit;

namespace SlideFiller.Application.Documents.Tests;

/// <summary>Tests of the document message handlers over mocked services.</summary>
public sealed class DocumentHandlerTests
{
	private static CancellationToken Ct => TestContext.Current.CancellationToken;

	/// <summary>The workbook identifier reaches the service unchanged.</summary>
	[Fact]
	public async Task Handle_SummarizeWorkbook_PassesIdentifierToService()
	{
		var service = Substitute.For<IWorkbookService>();
		var summary = new WorkbookSummary([]);
		service.SummarizeWorkbookAsync(new WorkbookIdentifier("data.xlsx"), Ct)
			.Returns(summary);

		var result =
			await new SummarizeWorkbookHandler(service).Handle(
				new SummarizeWorkbook(new WorkbookIdentifier("data.xlsx")), Ct);

		result.Should().BeSameAs(summary);
	}

	/// <summary>The presentation identifier reaches the service unchanged.</summary>
	[Fact]
	public async Task Handle_SummarizePresentation_PassesIdentifierToService()
	{
		var service = Substitute.For<IPresentationService>();
		var summary = new PresentationSummary([]);
		service.SummarizePresentationAsync(new PresentationIdentifier("deck.pptx"), Ct)
			.Returns(summary);

		var result =
			await new SummarizePresentationHandler(service).Handle(
				new SummarizePresentation(new PresentationIdentifier("deck.pptx")), Ct);

		result.Should().BeSameAs(summary);
	}

	/// <summary>A file that cannot be used fails the request with its problem.</summary>
	[Fact]
	public async Task Handle_UnusableWorkbook_ThrowsItsProblem()
	{
		var workbook = new WorkbookIdentifier("data.xlsx");
		var missing = new WorkbookProblem.NotFound("data.xlsx");
		var service = Substitute.For<IWorkbookService>();
		service.PreviewRowsAsync(workbook, "People", new AllRowFilter(), Ct).Returns((Result<RowPreview>)missing);

		var act = async () => await new PreviewRowsHandler(service).Handle(
			new PreviewRows(workbook, "People", new AllRowFilter()), Ct);

		(await act.Should().ThrowAsync<ProblemException>()).Which.Problem.Should().Be(missing);
	}
}
