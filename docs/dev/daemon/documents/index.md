---
title: Documents
---

How workbooks and presentations are opened and shared. Two more pages explain what a run does with a presentation:
[Templates and slides](/daemon/documents/templates) and [Saving a presentation](/daemon/documents/saving).

## Presentations

Presentations are read from `.pptx` and `.potx` and written as `.pptx` or `.ppsx`. Files with macros are not accepted.
A presentation (`OpenXmlPresentationService`) is read whole into memory and its file closed.

## Workbooks

Workbooks are read-only (`ExcelWorkbookService`, ExcelDataReader): `.xls`, `.xlsx`, `.xltx`, `.xlsb`, `.csv` and `.tsv`.
The sheets are read into memory on open and the file is closed. `CellText` gives a cell the text Excel shows by applying
the number format stored in the cell, in the culture of the machine; add no formatting of our own. The separator of a CSV
file is found among comma, semicolon, tab and `|`, unless the request names one.

## One copy of each open file

A file that is only read lives in one place, `SourceFiles`, with one entry for each file. Opening it is a use: the first
loads the file, all uses at the same time share it, and the last one to be disposed releases it. No timer keeps a file for
someone who may come later. A file with another time or size on the disk is loaded beside the old one, which stays until its
own last use ends. A workbook never changes after it was read, so all uses get the same sheets. Of a presentation
(`TemplateFile`) the bytes are shared and each user gets a document of its own over them: the SDK parses a part when it is
first read, which two jobs cannot do at once on one document.

## Summaries for the form

`SummarizeWorkbookAsync` and `SummarizePresentationAsync` open a file, let the model describe itself and close it again.
The daemon draws no slides. A [slide renderer](/daemon/renderer), another process of the same program,
draws those the app shows.
