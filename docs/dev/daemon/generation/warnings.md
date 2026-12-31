---
title: Log lines and warnings
---

What a run tells of its slides. The form of a line is in [Logs](/daemon/logs), and every kind of line in
[Log files](/protocol/log-files).

## What a warning means

The user set up a text or a picture and expects it on the slide, so a warning means: the result is not that. Everything on
the way there is `Information`, also a failure of the app that another crop or column made good. Each step is a line of its
own (`ItemContents`), and none holds what is in a cell: only the name of the column. The pictures of the next rows are
fetched before those rows begin, so `PictureQueue` holds their lines until the slide waits for them, and `SharedDownload`
tells the steps of one download to every row that waits for it. The first of them also gets what happened before it came. A
row that comes after the download only gets `ItemReused`.

## Warnings of a worksheet

Warnings of a worksheet are removed links to other slides, placeholders without a column, and the names the recipe uses that
the files do not have (`MissingNames`: column, duplicate column, picture shape, placeholder), and nothing else. A missing
column counts only when the worksheet has none of the columns of its instruction. The checker and the job share that rule.
They describe the file as it is: a slide made again is not counted twice, and `WorksheetState.Missing` keeps a name from
being told twice after a resume.

## Who tells what in the log

A group of jobs (`Workflow.Groups`) is a template slide here. Each line of the log is on the level it is about. The run tells
of its start, pauses, network and end; the template slide of its file and, once all its worksheets are over, of
`Template.Done`; the workbook of its file; the worksheet of its own work. A template or workbook that many worksheets use is
told of once for each attempt, whether it was opened or failed. The worksheets that failed with it have the problem as their
error, but no line of their own.
