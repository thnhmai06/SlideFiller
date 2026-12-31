---
title: Run tree
sidebar_position: 2
---

Runs are arranged in levels. Click a row to open or close it.

| Level | What it is | Contains |
|---|---|---|
| Run | One click of **Run** | Log, template slides |
| Template slide | One slide of the template file | Log, workbooks |
| Workbook | One Excel or CSV file | Log, worksheets |
| Worksheet | One presentation that's created | Log, [rows](rows.md) |

At each level, only one row is open at a time.

## Parts of a row {#parts}

![A run row](/img/en/run-row.png)

| No. | Part | What it shows or does |
|---|---|---|
| 1 | Handle ⠿ | Drag to [change the order](controls.md#order-and-priority) |
| 2 | Name | Click to open. Point to it to see the path, creation time, and save folder |
| 3 | Open folder and open file buttons | [Open files and folders](#files) |
| 4 | Status | [Running, waiting…](#status) |
| 5 | Number of slides and progress bar | How many are done out of the total. A `?` means the rows aren't all counted yet |
| 6 | Controls | [Pause, resume, stop](controls.md) |
|   | Number of warnings | [Go to each warning](#warnings) |

A part without a number shows only when there is something for it.

A run you just created, or one that just ended, has a dot next to its name. The dot goes away when you open it.

## Status {#status}

| Status | Meaning |
|---|---|
| **Running** | Slides are being made |
| **Waiting** | Waiting for its turn. The worksheet starts on its own, and you don't need to do anything |
| **Paused** | Waiting for you to click **Resume** |
| **Done** | All slides are made |
| **Failed** | Stopped because of a fault. After you fix it, you can click **Resume** |
| **Stopped** | You stopped it. It can't be resumed |

The status of a run, template slide, and workbook comes from the worksheets inside: as long as one worksheet is running, the whole run is *Running*.

While the app carries out your command, the status is *Pausing…*, *Stopping…*, or *Deleting…*.

### When there's an error {#errors}

A worksheet that fails doesn't stop the other worksheets. Click **Failed**, or the red mark next to the status, to go to that worksheet. Click the worksheet to open it. The red box inside gives the reason and what to do.

After you fix the cause, click **Resume** on the worksheet. The slides already made are kept, and the work continues from the next slide.

## Warnings {#warnings}

A warning means a slide didn't turn out the way you set it up, for example a picture is missing. The run continues.

Click the number to go to the first warning. The app opens the levels and rows it needs to. Click again to go to the next one, or hold <kbd>Shift</kbd> and click to go back.

## Open files and folders {#files}

| Button on | Opens | Available when |
|---|---|---|
| Run | The save folder | The run has ended |
| Template slide | The template file, and the folder of the presentations made from it | The template file can always be opened. The folder is available when all the worksheets inside have ended |
| Workbook | The folder of the presentations made from it | All the worksheets inside have ended |
| Worksheet | The presentation | The worksheet isn't running or waiting, and has at least one slide |
| Worksheet | The folder of the presentation | The worksheet has ended |

To check the result partway, pause the worksheet and open the presentation. Remember to close the file before you resume.

If a folder or file is no longer where it was, the app says so below the row. For a folder, the app opens the nearest folder that still exists.
