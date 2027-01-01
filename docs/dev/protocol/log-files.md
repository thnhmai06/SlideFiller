---
title: Log files
---

Both logs are NDJSON with the extension `.log`: UTF-8, one JSON object per line, with the same field names as on the wire.

```ts
type Level = "Trace" | "Debug" | "Information" | "Warning" | "Error" | "Critical"

type LogLine = {                    // of a run: Run.logPath
  number: number, timestamp: Time, level: Level,
  at: At, attempt: number,
  content: Content | null,          // null: a technical line
  message: string, error: string | null
}
type SystemLine = {                 // of the daemon: daemon.getInfo().logPath
  number: number, timestamp: Time, level: Level, message: string, error: string | null
}
```

`content` is a `Problem` or `{ type, ...data }` with one of the types below. `error` is technical detail, such as a stack
trace.

- `at` is the level the line belongs to. "Cannot open DiemHK2.xlsx" belongs to the workbook and is written once under each
  of its templates, not on each of its worksheets. A problem of a template is written once on the template in the same way.
  The worksheets themselves fail with that problem in `Worksheet.error`.
- `attempt` counts how often the item in `at` was set going (for a row: its worksheet): 1 at first, and one more each time it
  goes on after a pause, a failure or a crash. Draw "resumed at …" where it changes and dim older errors. Giving a place to
  another worksheet and getting it back is the same attempt.
- `number` starts at 1 and has no gaps in the file. It goes on when the file is opened again.
- A line is in the file before its event is sent. You may read while the daemon writes, and may hold the file open when a
  run is deleted.
- Ignore a last line without a line end: it is unfinished.
- The file keeps every level. Show `Information` and higher. Events are sent for those only, so a gap in the numbers of
  events is normal and does not mean that one was lost.
- The log of the daemon is in English; show it as it is. The newest 20 files are kept.
- Passwords and what a cell holds are never logged, the link or path of a picture included. A line names the column.

Content of the log of a run (▲: counted as a warning):

| Level | Type | Data | When |
|---|---|---|---|
| run | `Run.Started` | `templates`, `worksheets` | |
| run | `Run.Paused`, `Run.Resumed`, `Run.Stopped` | | |
| run | `Run.Finished` | `templates`, `worksheets`, `warnings`, `failed`, `seconds` | the last line, a summary; `seconds` is the time at work since the daemon started, without pauses |
| run | `Run.NetworkLost`, `Run.NetworkWaiting`, `Run.NetworkBack` | | no server answers, so the pictures that are needed wait; the rows show `WaitingForNetwork` |
| template | `Template.Opened` | `path`, `slide` | the file was read; once for each attempt |
| template | `Template.Done` | `template`, `worksheets`, `warnings`, `failed` | all worksheets of the template have ended |
| workbook | `Workbook.Opened` | | |
| worksheet | `Worksheet.Waiting` | | it wants to run and has no place |
| worksheet | `Worksheet.Started`, `Worksheet.Resumed` | | |
| worksheet | `Worksheet.Paused`, `Worksheet.Stopped` | | the user did it to this worksheet alone |
| worksheet | `Worksheet.Read` | `rows` | |
| worksheet | `Worksheet.RowsChanged` | `before`, `after` | the total differs from the last attempt |
| worksheet | `Worksheet.FaceModelUnreadable`, `Worksheet.FaceDetectionFailed` | | a warning, once per worksheet: face detection does not work, with or without the model file as the reason |
| worksheet | `Item.StandIn` | `item`, `columns`, `missing` | the worksheet does not have `missing`, and `columns` of the same instruction stand in; once per worksheet for each item |
| worksheet | `Worksheet.Replaced` | `path` | an older file gives way to the result |
| worksheet | `Worksheet.SlidesFound` | `slides` | slides of an earlier attempt are in the file |
| worksheet | `Worksheet.StartedOver` | | the saved slides are gone |
| worksheet | `Worksheet.WentOn` | `slide` | where it goes on after either of these |
| worksheet | `Worksheet.SlidesSaved` | `slides`, `of` | a save before the last one |
| worksheet | `Worksheet.SlideLinksRemoved` ▲ | | the template links to other slides; once per worksheet |
| worksheet | `Worksheet.Saved` | `path`, `slides` | the result is in place |
| worksheet | `Worksheet.NothingToCreate` | | no row was left and no slide was made |
| worksheet | `Item.Unbound` ▲ | `item` | a placeholder has no column, so it stays as it is written; once per worksheet |
| row | `Row.Started` | | |
| row | `Item.ColumnBlank` | `item`, `column` | |
| row | `Item.ColumnError` | `item`, `column`, `error` | the cell holds an error of Excel, such as `#N/A`; it counts as blank |
| row | `Item.ColumnFailed` | `item`, `cause: Problem` | the column gave no usable picture; `cause.column` is `null` for the alternative picture |
| row | `Item.NextColumn` | `item`, `column` | that column has its turn |
| row | `Item.Downloading` | `item`, `column` | |
| row | `Item.TryFailed` | `item`, `status: number \| null` | one try failed; `null`: no answer |
| row | `Item.Retrying` | `item`, `attempt`, `of`, `seconds` | it is tried again after `seconds` |
| row | `Item.NetworkLost`, `Item.NetworkBack` | `item` | the picture waits for the network |
| row | `Item.Downloaded` | `item`, `bytes`, `seconds` | |
| row | `Item.Reused` | `item` | another row, or an earlier session, had the same link |
| row | `Item.DownloadedAhead` | `item`, `column`, `bytes`, `seconds` | the download was over before the row came for it |
| row | `Item.AheadFailed` | `item`, `column`, `status` | the link failed before the row came for it |
| row | `Item.Cropped` | `item`, `crop: Crop` | the crop that was used; none when the picture already fits |
| row | `Item.CropSkipped` | `item`, `crop: Crop` | the crop found nothing to go by, such as a face |
| row | `Item.CropFailed` | `item`, `crop: Crop`, `reason` | the app failed on it; `reason` is `Processing` or `FaceDetection` |
| row | `Item.NextCrop` | `item`, `crop: Crop` | that crop has its turn |
| row | `Item.Filled` | `item`, `column` | the column the text or picture came from |
| row | `Item.Conditional` | `item` | no column has a text, and the slide of this row has no gap for it: the name is only used by conditional blocks, or in a block of another name that is not shown |
| row | `Item.Missing` ▲ | `item`, `columns: string[]`, `result: "Empty" \| "TemplatePicture" \| "AlternativePicture"` | no column gave a text or a picture; once per placeholder and per picture |
| row | `Row.Done` | `slide`, `texts: Share`, `images: Share`, `warnings`, `seconds` | |

One line says one thing that happened at that moment. `item` is `{ kind: "Text" | "Image", name: string }`: a placeholder or
a picture shape of the template. `Share` is `{ filled: number, of: number }`. The lines of a row come in a fixed order:
its start, the texts, the pictures, its end.

A warning means that the result is not what was set up. A step on the way, such as a blank column before one with a text,
is `Information`. The text of an error typed by someone, or in a `.csv` or `.tsv` file, is a text like any other.

An error is written once, on its own level, as a line whose content is the `Problem`. The levels above do not
repeat it.

To build the list of rows of a worksheet, read this log: for a row that appears more than once the last `Row.Done`
counts, and `Worksheet.StartedOver` clears the rows before it. A `Row.Done` whose `slide` is after
`Worksheet.current` is not done, whatever older lines say.

The warnings `Worksheet.ColumnNotFound`, `Worksheet.DuplicateColumn`, `Template.ShapeNotFound` and
`Template.PlaceholderNotFound` are looked for again when a worksheet runs, in the files as they are then, and each is
written once on the worksheet and counted in `warnings`.
