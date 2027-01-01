---
title: The queue
---

Which worksheets run now, and what happens when the user changes the order.

The list a user sees is the queue: the order of the runs and, within a run, the order of its jobs. There is no separate
priority. Of the jobs that are `Running` or `Pending`, the first `maxConcurrentWorksheets` have the places (`Queue.Placed`).
`Runtime.Dispatch` applies this after every change: a reorder, a resume, a pause, a job that ends, a new run, a new limit.

A job that loses its place is interrupted with `Interruption.Yield`. It drops the slide under way, saves the finished
ones, becomes `Pending` and goes on by itself when it has a place again. The higher job starts only when the lower one has
left, so there are never more jobs running than places.

The example is a run of the workbook `DiemHK2.xlsx` with the worksheets Lop10A, Lop10B and Lop10C, one job for each, 32 rows
each, and 9 slides of Lop10C saved:

```mermaid
sequenceDiagram
    participant U as User
    participant R as Runtime
    participant B as Lop10B (running)
    participant C as Lop10C (pending)
    Note over R: 2 places: Lop10A and Lop10B
    U->>R: move Lop10C to the front
    R->>B: interrupt (Yield)
    B->>R: 14 slides saved
    Note over B: Pending
    R->>C: run
    C->>R: complete
    R->>B: run
    Note over B: goes on at slide 15
```

A `Failed` job keeps its position for when it is resumed. A run that is over has no order, and a resumed one goes last.
