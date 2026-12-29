/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: SlideFiller.Infrastructure.Documents
 * File: SharedWorkbook.cs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

using SlideFiller.Domain.Documents.Workbooks;
using SlideFiller.Infrastructure.Documents.Services;

namespace SlideFiller.Infrastructure.Documents.Adapters.Workbooks;

/// <summary>One use of a workbook that others may have open too.</summary>
/// <param name="use">The use, which ends with this workbook.</param>
internal sealed class SharedWorkbook(Use<Workbook> use) : Workbook
{
	/// <inheritdoc />
	public override WorkbookIdentifier Identifier => use.File.Identifier;

	/// <inheritdoc />
	public override IEnumerable<Worksheet> Worksheets => use.File.Worksheets;

	/// <inheritdoc />
	public override Worksheet? GetWorksheet(WorksheetIdentifier worksheet)
	{
		return use.File.GetWorksheet(worksheet);
	}

	/// <inheritdoc />
	public override void Dispose()
	{
		use.Dispose();
	}
}
