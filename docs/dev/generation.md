# Slide generation

The code is in `Application.Generation`. How a presentation is written is in [Presentation files](presentation-files.md),
how a picture is cut in [Images](images.md).

## Before a run

`generation.check` opens every workbook and template of the request once and reports every finding (`Checker`): one
`CheckedWorksheet` per mapping × worksheet, with the presentation path, the number of rows, the problems that block and the
warnings, and beside them the problems of the whole run (`Generation.NameMissing`, `Generation.NameTaken`, and
`Generation.TemplateRepeated` for a slide that is in two mappings).
`generation.run` checks again, starts nothing when there is a problem (`Generation.CheckFailed`, with both lists),
and else starts one `GenerationRun`. Runs are started one at a time (`Generator`), so two requests cannot take the same
run name or presentation name.

- The presentation is `{saveFolder}/{template name}/{workbook name}/{worksheet name}{ext}`. A template is named after its
  file, with `- slide {n}` when the run fills several slides of that file (`TemplateNames`); workbook and worksheet names
  are unique inside their template only. Only presentations whose names give the same
  path after forbidden characters are replaced are numbered. A file already there is the warning
  `Presentation.WillOverwrite`, never a reason for a new number.
- A worksheet without rows beside others that have some is a warning and gets no job. A workbook is judged under each
  template on its own.
- A run that is `Pending`, `Running`, `Paused` or `Failed` owns its presentation names, because it may go on.
- What can only be found later, such as a workbook that is open in Excel when the job starts, becomes the error of the
  job.

A group of jobs (`Workflow.Groups`) is a template slide here. Each line of the log is on the level it is about. The run tells of
its start, pauses, network and end; the template slide of its file and, once all its worksheets are over, of `Template.Done`;
the workbook of its file; the worksheet of its own work. A template or workbook that many worksheets use is told of once for
each attempt, whether it was opened or failed. The worksheets that failed with it have the problem as their error, but no
line of their own.

The input of a run (`GenerationInput`) is stored with it, so later changes to a form do not touch it.

## Where a job goes on

`WorksheetJob` counts the slides in its presentation, then takes over the whole slides of its spool
([presentation files](presentation-files.md)), and goes on after them. The first chosen row is slide 1, and nothing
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

A file the user edited in PowerPoint during a pause is taken as it is. Only what a new slide needs is checked
(`IPresentationFile.Accepts`): without its layout the job fails with `Template.Changed`.

It goes on **from a position, not from content**. The workbook and the template are read as they are now (the template
again only once no job of the run is at work), and positions
count after the row filter. With 50 rows instead of 32 it goes on from 10 to 50; with 5 it keeps its 9 slides and is
complete; a row inserted at the top can make a row appear twice. Guessing what the user meant by an edit would be worse
than a rule that fits in one sentence.

## Making the slides

- **Rows are read once.** The columns in use and the selected rows are read into memory, and the worksheet closes the
  workbook before any slide work.
- **Files shared in a run.** Worksheets that read the same workbook keep it open together, and so do worksheets that
  fill from the same template file (`SourceGroup`), so a file is loaded once while its group needs it. A workbook is
  needed until the rows are read, a template until the worksheet stops. The group gives the file back when none of its
  worksheets uses it, waits for a place or has yet to come for it, and always when no job of the run is at work. Every
  worksheet that enters opens a workbook again, so one that changed on disk is taken as it is now. A template is not
  kept: the first worksheet takes a sample of it (`ITemplateSample`) and lets the file go, and the others use that
  sample until the group gives it back.
- **Working folder.** `{WorkingRoot}/{run}/{template}/{workbook}/{worksheet}`, each level `Naming.FolderName`; where two
  worksheets of a run give the same folder, the later one is numbered. It holds the pictures that wait for a save,
  `{SHA-256 of the bytes}.png` or `.jpg`, and `save.undo` while a save is under way. A picture is written to a temporary file and
  renamed, and equal pictures are one file. `slides.tmp` holds the finished slides that wait. A job that takes none of
  them over empties the folder when it starts.
- **Holding the file.** `IPresentationStore.Open` keeps the presentation, or the older result, open without sharing until
  the job stops. A file another program holds is `Presentation.Locked`. When a write fails and the save folder is gone or
  cannot be written to, the problem is `Presentation.FolderNotWritable`.
- **What stays.** Pause, stop, failure and crash keep the slides that are saved. A pause, a stop and giving the place up save
  the finished ones first. Stop and delete remove the working folder (`DiscardAsync`) and never the presentation. The folder of the
  run goes with its cache when the run is over or deleted, and a new run starts with both folders of its name empty.
- **Memory.** A finished slide is packed into the spool at once, so memory does not grow with the slides of a
  worksheet, apart from the directory of the file. When no job is at work any more, the daemon gives memory back to the
  system with one aggressive collection (`Runtime.Quiet`). `System.GC.ConserveMemory` = 6 took a tenth to a fifth off the peak
  and cost no time. The concurrent collector stays on: without it a run of text alone took a fifth less time, but one
  with a picture on every slide, which is what the app is for, a tenth more.
- **A full disk** fails the worksheet with `Daemon.DiskFull` (`DiskFullProblem.Caused` reads the `HResult`). What is
  durable stays, and a resume goes on.
- **The database is never ahead of the file.** `SaveAsync` runs only after a save. The warnings are stored before it
  (`StoreAsync`), so a crash in between loses none; those of slides the file does not have are dropped on resume.
- **When it saves.** A save rewrites the slide list and the directory, so its cost still grows with the slides. `SaveClock` waits 20 times
  as long as the last save took, at least 30 seconds and at most 5 minutes. A pause, a stop, giving the place up and the end save at
  once, and so does a slide that has to wait for a lost network.
- **One slide at a time**: wait for its pictures, copy the template slide, fill the text (`TextComposer`, on every `TextBox` of the slide, and on
  the speaker notes when `fillNotes` is on), then place the pictures. Nothing is waited for once the slide is
  added, so the presentation holds whole slides only, whenever it is saved. `ct.ThrowIfCancellationRequested()` is called before each slide.
- **Text.** For each `TextInstruction` the first column with a non-blank cell wins. A cell with an error of Excel counts as
  blank (`Worksheet.GetRowErrors`, by the type of the cell, so a typed `#N/A` is a text). When none has a text the place
  stays empty, which is one warning per placeholder (`ItemMissing`). A name that the template uses in conditional blocks only
  (`ITemplateEngine.ScanShown`) is there to be blank, so then it is `ItemConditional` and no warning, unless a cell holds an
  error or the slide has a gap: `{{^Phone}}Mail: {{Mail}}{{/Phone}}` with both blank (`ITemplateEngine.ScanMissed`, asked for
  the row, as only its values say which blocks are shown). A name without a column leaves the same gap inside a block, and
  nothing tells it, because it may be a field of the items of a list. A placeholder no column is bound to has no value, so Mustache renders it as empty text, and the worksheet warns of it once (`ItemUnbound`).
  A value has one format, that of the first letter of the placeholder's name; the text around it keeps its own.
- **Pictures** (`PicturePicker`). The columns are tried in turn and the first that gives a *usable* picture wins, then the
  fallback, then the template keeps its own. Example: column "Ảnh" has a dead link and "Ảnh cũ" a good one, so the slide
  gets "Ảnh cũ" and no warning. When no column works, blank ones included, that is one warning per picture (`ItemMissing`),
  also when the fallback took its place. A picture never fails a slide. Only a folder of the app that cannot be written
  stops the worksheet (`Daemon.DiskFull`, `Daemon.NotWritable`).
- **Pictures ahead** (`PictureQueue`). While a slide is made, the pictures of the next 3 rows are downloaded and those of
  the next row are cropped, at most 8 at once in a worksheet. A cropped picture is written to the working folder at once,
  under a temporary name that no save deletes, and takes the name of its hash when its slide is made. The slides take them
  in order. All worksheets together work on half as many pictures at a
  time as the processor has cores, so the user can go on working. Cutting and encoding is most of the time of a run
  with pictures.
- **Rows ahead** (`RowsAhead`). A row whose pictures are downloaded or cropped before its turn is told as `Processing`
  with that stage, and as `Waiting` once all of it is done; in its turn it is `Processing` again. A picture that was
  already there is no work. Work cut off by a pause, a stop or a failure is not told as done: clients forget the rows of
  a worksheet that stops running, and `RunBoard` keeps the rows at work for `run.list` until then.
- **Log and warnings.** The user set up a text or a picture and expects it on the slide, so a warning means: the result is
  not that. Everything on the way there is `Information`, also a failure of the app that another crop or column made good. Each step
  is a line of its own (`ItemContents`), and none holds what is in a cell: only the name of the column. The pictures of the
  next rows are fetched before those rows begin, so `PictureQueue` holds their lines until the slide waits for them, and
  `SharedDownload` tells the steps of one download to every row that waits for it. The first of them also gets what happened before
  it came. A row that comes after the download only gets `ItemReused`.
- **What a cell may mean** is decided by `ImageSourcePolicy` alone: a full local path (only with `allowLocalPaths`), an
  `http`/`https` URL with a dotted DNS or IP host (a value without `://` gets `https://` first), or nothing usable. The
  fallback picture belongs to the author of the request and is exempt.
- **Warnings of a worksheet** are removed links to other slides, placeholders without a column, and the names the recipe uses that the files do not
  have (`MissingNames`: column, duplicate column, picture shape, placeholder), and nothing else. A missing column counts
  only when the worksheet has none of the columns of its instruction. The checker and the job share that rule. They
  describe the file as it is: a slide made again is not counted twice, and `WorksheetState.Missing` keeps a name from
  being told twice after a resume.

`ImageCache` is one per run, shared by its jobs, in `Runs/Cache/{run folder name}`. Looking up and downloading a link happen once,
with retries from `Network.Retry` (not for an answer that will not change, such as 404). A link that gave no answer at all is
not remembered: the next row that needs it asks again. At most 8 downloads run at once,
capped by `MaxDownloadBytes`; a file is checked to be a real picture before it gets its final name. `Prefetch` warms the
next 3 rows. The folder is deleted when the run is over.

A Google Drive link names its file, so `CloudClient` goes to the download and never opens the page that shows the file: after
about 500 of those pages in 5 minutes Drive answered 429 for all of them, and still gave the files.

**A lost network never costs a picture** (`NetworkWatch`). When the retries of a link end without any answer, the servers of
the last 3 pictures, of the last 3 links looked up ahead and `github.com` are asked too: a `HEAD` for the root page, no
redirect followed. An answer, whatever it says, means that the link is broken. Without one the run waits, asks again after 1,
2, 4 … seconds up to `MaxRetryDelay` and shows `WaitingForNetwork`; the stuck link is asked at its own address. When something answers, the
retries start again from zero. The worksheets of a run share one wait, and a pause or a stop leaves it at once.

Downloads share one speed limit, `Network.MaxBytesPerSecond` (0 = unlimited). `CloudClient` asks for it for every part of
a body, so a change applies at once. `BandwidthLimiter` reserves the time each part takes, holds no lock while it waits,
and its wait does not count towards the timeout. The resolved download address of a cloud link may contain a token: it is
never logged, stored or sent.

## The recipe

`Domain.Generation.Recipes.Recipe` is part of the request of a run: a flat list of `Mapping`s, with no graph and no ids.
One `Mapping` is one template slide with its text and image instructions, fed by one or more worksheets. `RowFilter` has a
closed set of shapes (`AllRowFilter`, `IndexRangeFilter`, `PartitionBlockFilter`). The daemon keeps no library of recipes.
An input read from the database goes through `RecipeNormalization`, which turns `null` lists into empty ones.
