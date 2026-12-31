---
title: Requests that read documents
---

`WorkbookFile` and `RowFilter` are described in [Requests that make presentations](/protocol/requests/generation).

```ts
document.workbook.summarize      WorkbookFile
  -> { sheets: { name: string, rows: number, headers: string[] }[] }

document.workbook.previewRows    { workbook: WorkbookFile, worksheet: string, rowFilter: RowFilter }
  -> { total: number, rows: { row: number, values: string[] }[] }

document.template.summarize  { path: string }
  -> { slides: { slide: number, width: number, height: number,
                 placeholders: string[], notePlaceholders: string[],
                 shapes: { name: string, x: number, y: number, width: number, height: number }[] }[] }
```

- `previewRows` returns at most 20 rows, those the filter keeps. `total` is how many it keeps. `row` is the number in the
  worksheet, header not counted, not in the filtered list. It is the `row` of the log and of `run.row.progressed`. `values`
  follow the order of `headers`.
- `shapes` are those that can take a picture, listed from back to front. Sizes and positions are pixels at 96 dpi.
- `placeholders` come from every text box of the slide: shapes, cells of tables, SmartArt graphics, and the titles, labels
  and text boxes of charts. `notePlaceholders` come from the speaker notes and are filled only with `fillNotes`. Both are
  names without braces. The names of the series and categories of a chart are data, and are not read or filled.
- A text that is not well formed, such as `{{#a}}` without `{{/a}}`, stays on the slide as it is written.
- The made slides keep the speaker notes, filled or as written. They have no comments.
- A file that cannot be read fails the whole request with a `Workbook.*` or `Template.*` problem.

| Use | Extensions |
|---|---|
| Workbook | `.xls`, `.xlsx`, `.xltx`, `.xlsb`, `.csv`, `.tsv` |
| Template | `.pptx`, `.potx` |
| Presentation | `.pptx`, `.ppsx` |

Another extension gives `Protocol.InvalidBody`.
