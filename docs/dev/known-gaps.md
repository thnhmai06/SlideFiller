---
title: Known gaps
---

These limits were checked in the code and are accepted for now. Open an issue before you change one.

- A row inserted or deleted above the saved position during a pause shifts the rest, so a row can appear twice or be
  missing. This is intended (see [Where a job goes on](/daemon/generation/resume)).
- After a power cut or a crash of the system, the slides since the last save can be lost and are made again, up to 5
  minutes of work with a very large file. A crash of the daemon alone keeps them (see
  [Saving a presentation](/daemon/documents/saving)).
- When a run is deleted while the drive with a half saved presentation is away, that save is not undone.
- When a stopped run still has a save to undo and a newer run with the same presentation is cut off in a save too, the
  older undo runs first and can take saved slides of the newer run.
- When the database is deleted as damaged, a save that was cut off at the same moment is not undone.
- A formula saved without its result (some tools write such files) reads as an empty cell; nothing is calculated.
- The names of the series and categories of a chart come from its data sheet and are not filled. The newer chart types
  (waterfall, treemap, funnel and the like) are copied as they are, titles included.
- A filled SmartArt graphic keeps the text sizes and the layout of the template until someone edits it in PowerPoint.
- The slide preview is drawn by Syncfusion in the renderer, not by PowerPoint: a font the machine lacks is replaced by the
  fallback font or by one Syncfusion picks, so line breaks and shrunk text can differ.
- The slide preview does not draw a SmartArt graphic of a file the daemon made: the Open XML SDK writes absolute part names,
  and Syncfusion looks for relative ones. Both are allowed by the format, and templates from PowerPoint are drawn.
- A preview picture has one size, so it is blurred when zoomed beyond it.
- A template with a broken picture of a few bytes can make Syncfusion loop without an end while it draws: that slide keeps
  loading and its renderer keeps a processor busy until it is closed. A thread cannot be stopped from outside.
- A preview that failed, also of a file that another program held locked, is not tried again until no box has the file or
  the fallback font changes.
- A name without a column that stands only inside a block leaves a gap where the block is shown, and nothing tells it.
- A text box whose blocks and ends do not match stays as it is written, but the log tells its names as in any other box: as
  filled when the cells have a text, as left empty when they are blank.
- A placeholder with a line break or a paragraph break in its name is not offered, and it is empty on the slide without a
  warning.
- The password of a workbook is stored in plain text in the database, as part of the input of the run.
- An image URL that points to a private network or the local machine is allowed: `ImageSourcePolicy` checks only the
  scheme and the host shape.
- A full disk is told as `Daemon.DiskFull` only where the daemon writes files of a run; the database and the settings
  still give `Daemon.Failed`.
- StreamJsonRpc sets no message-size limit; the pipe is protected only by `CurrentUserOnly`.
- One daemon serves all copies of the app a user has. A copy opened while the daemon of another one runs shows the runs and
  the daemon's settings of that one, and cannot show its logs. The daemon ends with the copy that started it, also while
  another one uses it.
- A daemon that hangs cannot stop itself when the app is gone. It keeps the lock until it is killed.
- The lock of the daemon, the cache of the web view and the entries for notifications and the menu stay on the machine and do
  not go with a portable copy.
- The draft of New is saved 0.3 seconds after an edit, and quitting does not wait for it, so the last edit before it can be
  lost.
- On Windows the data folder has the permissions of the folder the app was unpacked in, so in a shared one others can read it.
  Permissions of its own would name an account of this machine and lock the user out of a drive taken to another one.
- Installing an update was tried on Linux only, with a package put where the daemon downloads it to.
- Velopack reads only the 10 newest releases of GitHub. With ten or more pre-releases after the last stable release, the
  Stable channel does not see that release.
- Linux has no taskbar progress without an end, and Windows reports a click on a notification only while it is on the screen.
