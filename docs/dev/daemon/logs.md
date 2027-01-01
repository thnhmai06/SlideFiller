---
title: Logs
---

There is one log for each run, for the user, and one for the daemon, for whoever looks for a fault.

## The log of a run

The log of a run is a file of data, `Logs/Runs/{run folder name}.log`: one JSON object per line (`LogLine`). Clients read the
file themselves, and the state of each finished slide comes from there. There is no second store of slides and no request
to page through one.

- `at` says where a line belongs (`run`, `template`, `workbook`, `worksheet`, `row`), `attempt` how often that item was set
  going, `content` is a typed `LogContent` or `Problem`, and `message` one English sentence.
- `ILog.At(level, id)` goes one level deeper; the workflow module does not know what the levels mean. `Generation` writes a
  problem of a template once, on the template, and one of a workbook once under each of its templates, even when it stops
  three jobs.
- `LineFile` numbers a line, writes it, flushes it, and only then announces it, so a line that an event announced can be
  read. A file opened again goes on after its last line; a line torn by a crash is ended first.
- Lines of `Information` and higher are sent as `run.logged`. `run.row.progressed` is live only and is
  written nowhere.
- A log that cannot be opened or written costs its lines, never the run. The daemon's own log says so once a run.

## No cell text and no password in any log

The text of a cell and a password are in no level and no field, and neither is the link or path of a picture. A line names
the column.

## Lines read the same on every computer

The clients translate the words, but times are `dd/mm/yyyy hh:mm:ss +hh:mm` as
the daemon wrote them and numbers have a dot and no separators (`logTime`, `logSize` in `clients/desktop/src/lib/format.ts`).
The file itself keeps ISO 8601.

## Every sentence has one shape

The shape is `[Text|Image "name": ]what happened[ (figures or reason)]`, one action a line. `logText` adds
the first part to every content with an `item`, so a new kind of line needs only its own words.

## The log of the daemon

The daemon's own log is `Logs/System/{start time}.log`, one file per run of the daemon, in the same form without `at` and
`content`. Sending a log line can itself log. Three rules stop a loop: a line produced while one is being announced is
announced after it; `ClientSession.Enqueue` cancels the session **before** it logs that the client fell behind; and a
failure to announce a line is written to the file only.
