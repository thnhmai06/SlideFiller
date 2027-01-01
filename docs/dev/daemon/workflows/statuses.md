---
title: Statuses and commands
---

What the statuses of a job mean, how they follow each other and what a command does to them.

```mermaid
stateDiagram-v2
    [*] --> Pending
    Pending --> Running: gets a place
    Running --> Pending: gives its place up
    Running --> Paused: pause
    Pending --> Paused: pause
    Paused --> Pending: resume
    Running --> Complete
    Running --> Failed: a problem
    Failed --> Pending: resume
    Pending --> Cancelled: stop
    Running --> Cancelled: stop
    Paused --> Cancelled: stop
    Failed --> Cancelled: stop
```

`Pending` goes on by itself, `Paused` waits for the user. The status of a run is derived from its jobs
(`Statuses.Combine`) and never stored. Which command a status accepts is in `Statuses` (`CanPause`, `CanResume`,
`CanStop`, `CanDelete`).

## Pausing is cancelling

The job's token is cancelled, and the job saves, closes its files and ends. A user can then
edit the workbook in Excel.

## Commands

A command takes a list and answers with an `Outcome` for each item (`Accepted`, `NotAllowed`, `NotFound`); one bad
item does not affect the others. Reordering is all or nothing.

## Deleting

Deleting a job needs it to be over; a run can be deleted at any time and is stopped first. The rows, the log and the
picture cache go, the presentations on disk stay.

## `attempt`

`attempt` counts how often a user or a failure set a job going again. Giving a place up does not raise it.

## After a crash

What was `Running` or `Pending` is `Paused`, exactly as after a normal stop. Nothing goes on by
itself.

## A new limit

`Runtime.Rebalance()` applies a new `maxConcurrentWorksheets` at once; `RebalanceHandler` calls it when the settings change.
