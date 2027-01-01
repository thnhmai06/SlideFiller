---
title: Conventions and shared types
---

## Conventions

- Field names are camelCase and enum values PascalCase strings. Times are ISO 8601.
- A name is a plain string. Addresses are flat: `"worksheet": "Lop10C"`.
- A field marked `?` may be left out of a request. In a reply or an event every field is present, and `null` means that
  there is no value.
- Paths are absolute. A path that is not is refused.
- Ignore events and fields you do not know, so that a newer daemon keeps working with your client. The daemon refuses
  unknown messages.
- Every event has a `timestamp`.

The shapes below use TypeScript notation because it is short.

## Shared types

```ts
type Name = string
type Time = string

type WorksheetName = { template: Name, workbook: Name, worksheet: Name }   // inside one run
type WorksheetRef = { run: Name, template: Name, workbook: Name, worksheet: Name }
type At = { run: Name, template: Name | null, workbook: Name | null, worksheet: Name | null, row: number | null }

type Status = "Pending" | "Running" | "Paused" | "Complete" | "Failed" | "Cancelled"
type Outcome = "Accepted" | "NotAllowed" | "NotFound"

type Run = {
  name: Name, status: Status,
  order: number | null,                     // null: it is not in the queue
  created: Time, finished: Time | null,
  saveFolder: string, logPath: string,
  warnings: number,                         // the sum of its worksheets
  templates: Template[]
}
type Template = {
  name: Name, path: string,                 // the presentation the slide is in
  slide: number,                            // from 1
  status: Status,
  warnings: number,                         // the sum of its worksheets
  workbooks: Workbook[]
}
type Workbook = {
  name: Name, path: string, status: Status,
  warnings: number,                         // the sum of its worksheets
  worksheets: Worksheet[]
}
type Worksheet = {
  name: Name,
  source: string,                           // the name of the sheet in the workbook
  presentation: string,                     // the path of the result
  status: Status, order: number | null,
  current: number, total: number | null,    // rows made and to make, see below
  warnings: number, finished: Time | null,
  error: Problem | null                     // why it is Failed
}
```

`total` is known from the start: it is the number of rows counted when the run was made, also for a worksheet that
is waiting or was paused before its first start. Once the worksheet has read the rows itself, the number it read
counts, and it differs when the workbook changed in between.

`order` is for comparing: a smaller number comes first. Numbers may have gaps, so do not count with them.

`error` is stored. It is still there after a restart of the daemon, and it is cleared when the worksheet goes on.

## Status

| Status of a worksheet | Meaning | How it goes on |
|---|---|---|
| `Pending` | It waits for a place | by itself |
| `Running` | It is being made | |
| `Paused` | The user, a stop of the daemon or a crash paused it | the user resumes it |
| `Failed` | It cannot go on; `error` says why | the user repairs the cause and resumes it |
| `Complete` | The presentation has all its slides, or there was nothing to make | |
| `Cancelled` | The user stopped it; the finished slides stay in the presentation, and `current` says how many | |

`Pending` goes on by itself. `Paused` waits for the user. Never show one as the other.

The status of a workbook, of a template and of a run follows from their worksheets. The first line that fits counts: some
worksheet is `Running`, then `Pending`, then `Paused`, then `Failed`, then `Cancelled`. It is `Complete` only when every
worksheet is.
