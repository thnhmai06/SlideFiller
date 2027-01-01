---
title: Where a job goes on
---

A first run, a resume and a restart after a crash are one call, and the job finds out by itself where to go on.

`WorksheetJob` counts the slides in its presentation, then takes over the whole slides of its spool
([Saving a presentation](/daemon/documents/saving)), and goes on after them. The first chosen row is slide 1, and nothing
checks this. The count of the file is right, not the stored number.

After a crash the daemon shows the stored number plus the slides that wait in the spool. The stored number stays as it
is, and going on corrects what is shown.

| Saved state | What exists | What the job does |
|---|---|---|
| nothing | nothing, or an older result | makes slide 1; the first save replaces the older result |
| 9 slides | a file with 9 slides | goes on at 10 |
| 9 slides | a file with 12: it crashed before the state was saved, or the user added some | goes on at 13 |
| 9 slides | a file with 5: the user removed some | goes on at 6 |
| 9 slides | no file | slide 1, logs `Worksheet.StartedOver` |
| 9 slides | a file that cannot be read | fails with a `Template.*` problem about it and leaves it alone |
| any | a file with as many slides as rows, or more | is done |

`WorksheetState.HasFile` tells the job's own file from an older result. It is stored after the older file was emptied and
before the first save, while the undo record already says that there was no file.

## Files that changed

A file the user edited in PowerPoint during a pause is taken as it is. Only what a new slide needs is checked
(`IPresentationFile.Accepts`): without its layout the job fails with `Template.Changed`.

It goes on **from a position, not from content**. The workbook and the template are read as they are now (the template
again only once no job of the run is at work), and positions
count after the row filter. With 50 rows instead of 32 it goes on from 10 to 50; with 5 it keeps its 9 slides and is
complete; a row inserted at the top can make a row appear twice. Guessing what the user meant by an edit would be worse
than a rule that fits in one sentence.
