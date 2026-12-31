---
title: Results
sidebar_position: 4
---

The **Results** tab keeps the runs that have ended: done, failed, or stopped. Here you open presentations, find out why there are warnings, resume what failed, and delete what you no longer need.

![The Results tab](/img/en/results.png)

## Parts {#parts}

| No. | Part | Use it to |
|---|---|---|
| 1 | [Search and filter](progress/search.md) | Same as in **Progress** |
| 2 | **Select** | [Select several items at once](progress/controls.md#several-at-once) |
| 3 | **Delete all** | [Delete runs from the list](#deletion) |
| 4 | Date groups | Today, yesterday, last week… The most recently ended runs come first |
| 5 | [Run tree](progress/tree.md) | Open each level as in **Progress**, with the same [rows](progress/rows.md) and [log](progress/log.md) |
|   | **Resume all** | [Resume the worksheets that failed](#resume). Appears only when there are errors |

A part without a number shows only when there is something for it.

A dot on the **Results** tab name means a run has just ended that you haven't opened.

## Open presentations {#opening-presentations}

1. Open the run, the template slide, and the workbook.
2. On the worksheet, click the button that opens the presentation.

To see all the files in File Explorer or Finder, click **Open folder** on the run's row.

If you moved or deleted a file, the app shows *The presentation “…” was not found in “…”* when you click. The run stays in the list.

## Resume what failed {#resume}

1. Click **Failed** to go to the worksheet that failed, then open it.
2. Read the reason and what to do in the red box.
3. Fix the cause, for example close the file that's open in PowerPoint.
4. Click **Resume**. The run goes back to **Progress** and continues from the next slide.

You can't resume a stopped worksheet. Create a new run, and use [**Range**](new/template-slide/data.md#row-selection) if you only want to do the rest.

## Delete from Results {#deletion}

Click **Delete** on a row, or **Delete all** at the top. The app always asks you to confirm.

| Deleted | Kept |
|---|---|
| The run in the list | The presentations created |
| Its log | The workbook and the template file |
| The workbook password saved with it | |

- You can't resume a failed worksheet after you delete it.
- When the last worksheet of a run is deleted, the whole run disappears.
- You can use the name of a deleted run again.

Runs stay in the list until you delete them. They don't disappear over time.
