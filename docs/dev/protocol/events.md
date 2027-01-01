---
title: Events
---

What the daemon tells every client without being asked.

```ts
"run.added"             { revision, run: Run }                      // the whole tree
"run.changed"           { revision, run: Run without templates }
"run.deleted"           { revision, run: Name }
"run.reordered"         { revision, runs: Name[] }                            // the whole queue
"run.logged"            { run: Name, line: LogLine }

"run.template.changed"  { revision, run: Name, template: Template without workbooks }
"run.template.deleted"  { revision, run: Name, template: Name }

"run.workbook.changed"  { revision, run: Name, template: Name, workbook: Workbook without worksheets }
"run.workbook.deleted"  { revision, run: Name, template: Name, workbook: Name }

"run.worksheet.changed"    { revision, run: Name, template: Name, workbook: Name, worksheet: Worksheet }
"run.worksheet.deleted"    { revision, run: Name, template: Name, workbook: Name, worksheet: Name }
"run.worksheet.reordered"  { revision, run: Name, worksheets: WorksheetName[] } // the whole queue of the run

"run.row.progressed"  { run: Name, template: Name, workbook: Name, worksheet: Name, row: number, slide: number | null,
                               status: "Processing" | "Waiting" | "Done",
                               stage: "None" | "Downloading" | "WaitingForNetwork" | "CroppingImage" | "SavingSlide" }

"settings.changed"           { revision, settings: Settings }
"update.changed"             { revision, update: UpdateState }
"daemon.logged"         { line: SystemLine }
```

- `changed` carries the whole row after the change, never a difference. Replace what you have.
- On `run.reordered` and `run.worksheet.reordered`, give each listed item its position in the list, from 1, as its
  `order`.
- Progress may skip numbers: `current` may go from 14 to 17. A change of status is never skipped.
- One change of a worksheet is told for the worksheet, then its workbook, then its template, then its run.
- `run.row.progressed` is about a row at work, and a worksheet has several at once: the one being made, and the next
  ones, whose pictures are got ready ahead. Such a row is `Processing` while that is done (`Downloading`,
  `WaitingForNetwork` or `CroppingImage`), `Waiting` once it is done, and `Processing` again in its turn. Keep one entry
  for each row until it is `Done`. When a worksheet stops being `Running`, forget all its unfinished rows.
- A row event has no `revision`. `rows` of `run.list` holds the rows at work at that moment; an event you got for the
  same row since wins over it.
- `row` is the row of the worksheet, and `slide` the slide it became, known once the row is `Done`.
