---
title: Requests about runs
---

## Reading runs

```ts
run.list  {}  ->  { revision: number, runs: Run[], rows: RowProgress[] }   // RowProgress: the body of run.row.progressed
```

Every run with its whole tree. There is no filter. Rows are not in the tree: the finished ones are lines of the log file.

```mermaid
flowchart LR
    R["run: Bảng điểm HK2"] --> T["template: Phieu diem, slide 1"]
    T --> W["workbook: DiemHK2.xlsx"]
    W --> A["worksheet: Lop10A, Complete"]
    W --> B["worksheet: Lop10B, Running"]
    W --> C["worksheet: Lop10C, Pending, 9 of 32"]
    C -.-> S["rows 1 to 9: log file"]
```

## Commands on runs and worksheets

```ts
run.pause | resume | stop | delete
  { runs: Name[] }  ->  { run: Name, outcome: Outcome }[]

run.worksheet.pause | resume | stop | delete
  { worksheets: WorksheetRef[] }  ->  { run: Name, template: Name, workbook: Name, worksheet: Name, outcome: Outcome }[]

run.reorder            { runs: Name[], before: Name | null }              ->  Outcome
run.worksheet.reorder  { run: Name, worksheets: WorksheetName[], before: WorksheetName | null }  ->  Outcome
```

The daemon judges every item on its own and answers in the order of the request. One refused item does not affect the
others. There is no command for a workbook: send all its worksheets.

| Command | Accepted for a worksheet that is | Accepted for a run that has |
|---|---|---|
| pause | `Pending`, `Running` | such a worksheet |
| resume | `Paused`, `Failed` | such a worksheet |
| stop | `Pending`, `Running`, `Paused`, `Failed` | such a worksheet |
| delete | `Complete`, `Failed`, `Cancelled` | any status: a run that is not over is stopped first |

- `NotFound`: the name is unknown, or the address does not fit together (the worksheet is not in that workbook, template or
  run).
- `Accepted` means that the daemon took the command, not that the work already stopped. Events tell the rest. Only
  `run.delete` answers after the runs have stopped and their names are free, which can take as long as the slide under way.
- Stopping saves the finished slides first. Stopping and deleting never delete a presentation, whether it is complete or not.
- Deleting removes the item from the lists. A deleted run takes its log file and its picture cache with it, and stays
  deleted after a restart.
- Deleting the last worksheet of a workbook deletes the workbook, the last one of a template the template, and the last
  one of a run the run. The events follow from the inside out: `run.worksheet.deleted`, `run.workbook.deleted`,
  `run.template.deleted`, `run.deleted`.
- A worksheet makes its presentation under the final name from the first save on, which comes about half a minute after
  it starts, or when it pauses, stops or ends before that. An older file of that name stays until then. While the
  worksheet is `Running` the daemon holds the file: on Windows no other program can open it, elsewhere none should. In any
  other status it can be opened and edited, and it holds the slides that are saved.
- A resumed worksheet counts the slides in the file and goes on after them, also when the user added or removed some. Without
  a file it begins at slide 1.

Reordering:

- The named items move together, in the order given, to just before `before`. `null` puts them at the end. When the order
  is A, B, C, D, then `{"runs": ["C", "D"], "before": "A"}` gives C, D, A, B.
- It is all or nothing. An unknown name gives `NotFound`. An item without a place in the queue, or a `before` that is one of
  the moved items, gives `NotAllowed`. Either way nothing moves.
- To drag a workbook, send all its worksheets. A workbook stands where its first worksheet stands.
