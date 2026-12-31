---
title: Run controls
---

You can pause, resume, stop and reorder runs in [Progress](progress.md), at every level: a whole run, one template slide, one workbook or one worksheet.

## Pause, resume and stop

| Button | What happens |
|---|---|
| **Pause** | The finished slides are saved and the file is closed. You can go on at any time |
| **Resume** | The work goes on after the last saved slide. This also works for a worksheet that failed |
| **Stop** | The finished slides are saved and the work ends for good. You are asked first, because it cannot be resumed |

A button on a run, a template slide or a workbook acts on everything in it that can still go on. The slide that is being made when you pause or stop is dropped and made again later.

**Pause all**, **Resume all** and **Stop all** in the upper bar act on all runs. Stopping always includes worksheets that a search or filter hides, and the question says how many those are.

## Order and priority

The list is a queue: what is higher goes first. By default five worksheets are made at the same time, and you can change that in the [settings](settings.md#performance).

| To do this | Do that |
|---|---|
| Move a run, template slide, workbook or worksheet | Drag it by its handle ⠿, or click its name and press <kbd>Alt</kbd>+<kbd>↑</kbd> or <kbd>↓</kbd> |
| Bring a run to the front | Point at the left part of its line and click **Move to top** |
| Send a run to the end | Point at the right part of its line and click **Move to bottom** |

Template slides move within their run, workbooks within their template slide, and worksheets within their workbook. You can do this while they are running: a worksheet that has to give way saves its finished slides and goes on when it is its turn again.

What is over goes to the end of the list and has no place in the queue.

## Several at once

Click **Select** in the upper bar. Checkboxes take the place of the icons.

![The upper bar while selecting](/img/en/progress-choose.png)

| Part | What it does |
|---|---|
| Checkbox of a line | Selects it with everything in it |
| **Select all**, <kbd>Ctrl</kbd>+<kbd>A</kbd> | Selects all lines in sight, so a search or filter narrows it down |
| **Pause (n)**, **Resume (n)**, **Stop (n)** | Act on the selected worksheets. The number says for how many the action is possible |
| ×, <kbd>Esc</kbd> | Stops selecting |

You can still open lines, but not change their order.

## File changes during a pause

While a run is paused, you can open and edit its files. When you resume:

- New content of the workbook is used from the next slide on. Slides that are already made do not change.
- Changes you made to the unfinished presentation stay.
- If you deleted the presentation, it is made again from the first slide.

:::caution Do not insert or delete rows above the current one

SlideFiller goes on by position: after 9 slides it takes row 10. If you insert a row near the top, one row appears twice. If you delete one, another is left out. Add new rows at the end.

:::

## Closed window and exit

Closing the window quits the app. Finished slides are saved and the runs are paused. Resume them the next time.

While you work in another window, a notification tells you when a run is finished and when something in it fails for the first time.

To let the runs go on with the window closed, turn on **Close to tray**, on macOS **Close to Dock**, in the [settings](settings.md#appearance). The app then stays in the system tray, or in the Dock. To quit it, choose **Quit** in the tray menu, or press <kbd>Cmd</kbd>+<kbd>Q</kbd> on macOS. **Show window** in the tray menu brings the window back. If your system has no tray, closing the window always quits the app.

## Crashes and power cuts

Open SlideFiller again. The run is there, paused, and goes on when you resume it. Finished slides that were still waiting for a save are kept on the disk, and the run takes them over. Only a power cut or a crash of the computer's system can lose the slides since the last save, up to about five minutes of work. Those are made again. When only the app crashed, the runs are saved as they are paused, and no slide is made again.
