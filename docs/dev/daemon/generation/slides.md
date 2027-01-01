---
title: Making the slides
---

What a `WorksheetJob` does from its first row to its last, and what it holds meanwhile.

```mermaid
flowchart TB
    R["Read the chosen rows,<br>close the workbook"] --> N{"A row left?"}
    N -- yes --> P["Wait for its pictures"]
    P --> C["Copy the template slide"]
    C --> T["Fill the texts"]
    T --> I["Place the pictures"]
    I --> S["Pack the slide into the spool"]
    S --> D{"Time to save?"}
    D -- no --> N
    D -- yes --> V["Save the presentation,<br>then store the position"]
    V --> N
    N -- no --> E["Last save"]
```

## Rows are read once

The columns in use and the selected rows are read into memory, and the worksheet closes the
workbook before any slide work.

## Files shared in a run

Worksheets that read the same workbook keep it open together, and so do worksheets that
fill from the same template file (`SourceGroup`), so a file is loaded once while its group needs it. A workbook is
needed until the rows are read, a template until the worksheet stops. The group gives the file back when none of its
worksheets uses it, waits for a place or has yet to come for it, and always when no job of the run is at work. Every
worksheet that enters opens a workbook again, so one that changed on disk is taken as it is now. A template is not
kept: the first worksheet takes a sample of it (`ITemplateSample`) and lets the file go, and the others use that
sample until the group gives it back.

## Working folder

`{WorkingRoot}/{run}/{template}/{workbook}/{worksheet}`, each level `Naming.FolderName`; where two
worksheets of a run give the same folder, the later one is numbered. It holds the pictures that wait for a save,
`{SHA-256 of the bytes}.png` or `.jpg`, and `save.undo` while a save is under way. A picture is written to a temporary file and
renamed, and equal pictures are one file. `slides.tmp` holds the finished slides that wait. A job that takes none of
those over empties the folder when it starts.

## Holding the file

`IPresentationStore.Open` keeps the presentation, or the older result, open without sharing until
the job stops. A file another program holds is `Presentation.Locked`. When a write fails and the save folder is gone or
cannot be written to, the problem is `Presentation.FolderNotWritable`.

## What stays

Pause, stop, failure and crash keep the slides that are saved. A pause, a stop and giving the place up save the finished ones
first. Stop and delete remove the working folder (`DiscardAsync`) and never the presentation. The folder of the run goes with
its cache when the run is over or deleted, and a new run starts with both folders of its name empty.

## Memory

A finished slide is packed into the spool at once, so memory does not grow with the slides of a
worksheet, apart from the directory of the file. When no job is at work any more, the daemon gives memory back to the
system with one aggressive collection (`Runtime.Quiet`). `System.GC.ConserveMemory` = 6 took a tenth to a fifth off the peak
and cost no time. The concurrent collector stays on: without it a run of text alone took a fifth less time, but one
with a picture on every slide, which is what the app is for, a tenth more.

## A full disk

A full disk fails the worksheet with `Daemon.DiskFull` (`DiskFullProblem.Caused` reads the `HResult`). What is
durable stays, and a resume goes on.

## The database is never ahead of the file

`SaveAsync` runs only after a save. The warnings are stored before it
(`StoreAsync`), so a crash in between loses none; those of slides the file does not have are dropped on resume.

## When it saves

A save rewrites the slide list and the directory, so its cost still grows with the slides. `SaveClock` waits 20 times as long
as the last save took, at least 30 seconds and at most 5 minutes. A pause, a stop, giving the place up and the end save at
once, and so does a slide that has to wait for a lost network.

## One slide at a time

For each slide the job waits for its pictures, copies the template slide, fills the text (`TextComposer`, on every `TextBox`
of the slide, and on the speaker notes when `fillNotes` is on), then places the pictures. Nothing is waited for once the
slide is added, so the presentation holds whole slides only, whenever it is saved. `ct.ThrowIfCancellationRequested()` is
called before each slide.
