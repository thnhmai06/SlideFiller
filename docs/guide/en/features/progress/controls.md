---
title: Controls
sidebar_position: 3
---

You can pause, resume, stop, and reorder at every level: a whole run, a template slide, a workbook, or a worksheet.

## Pause, resume, and stop {#pause-resume-and-stop}

| Button | What happens | Asks to confirm |
|---|---|---|
| **Pause** | Saves the finished slides and closes the file. You can resume at any time | No |
| **Resume** | Continues after the last saved slide. Also works for a failed worksheet | No |
| **Stop** | Saves the finished slides and ends for good. You can't resume | Yes |

A button on a row applies to everything inside that row, including worksheets hidden by a search. The buttons at the top, such as **Pause all** and **Stop all**, apply to every run.

**Pause** and **Resume** share one place. As long as something inside can be paused, you see **Pause**. **Resume** appears when nothing there is running or waiting.

The slide that's partly done when you pause is dropped, and is made again from the start when you resume.

So when one worksheet is paused or failed while others are running, the row of the run and the top have only **Pause**. Click **Resume** on that worksheet itself, or [select it](#several-at-once) and click **Resume (n)**.

To remove a run for good, stop it, then [delete it in Results](../results.md#deletion). A run that ends while you have it open stays in **Progress** for the time being, and its rows then have the delete button too.

## Order and priority {#order-and-priority}

The list is a queue: rows at the top are done first. By default, five worksheets are processed at the same time. You can change this number in [Settings](../../settings.md#performance).

| To | Do this |
|---|---|
| Move a row | Drag the handle ⠿. Press <kbd>Esc</kbd> while dragging to cancel |
| Move with the keyboard | Click the name, then press <kbd>Alt</kbd>+<kbd>↑</kbd> or <kbd>Alt</kbd>+<kbd>↓</kbd> |
| Move a run to the top | Point to the left side of the row and click **Move to top** |
| Move a run to the bottom | Point to the right side of the row and click **Move to bottom** |

A row can move only within its level: a worksheet within its workbook, a workbook within its template slide, a template slide within its run.

You can change the order during a run. If another worksheet now has priority, the worksheet that has to give up its place saves its finished slides, goes back to *Waiting*, and continues on its own when its turn comes.

For example, you're making 500 invitations when your manager urgently needs 10 staff cards. Create a run for the 10 cards, then click **Move to top** on that run.

## Select several items at once {#several-at-once}

1. Click **Select** at the top, or press <kbd>Ctrl</kbd>+<kbd>A</kbd> to select everything shown.
2. Select the rows. Selecting a row also selects everything inside it.
3. Click **Pause (n)**, **Resume (n)**, or **Stop (n)**. The number is how many worksheets the action applies to.
4. Click × or press <kbd>Esc</kbd> to stop selecting.

![The buttons while you select](/img/en/progress-choose.png)

:::caution[With nothing selected, the buttons still apply to everything]

After you click **Select** and before you select any row, the buttons are still **Pause all** and **Stop all**. Read the button before you click it.

:::

A selected row that a search hides stays selected.

## Change files during a pause {#file-changes-during-a-pause}

While a run is paused, you can open and edit its files. When you resume:

- New content in the workbook is used from the next slide on. Slides already made don't change.
- What you edited in the presentation stays.
- If you deleted the presentation, it's made again from the first slide.
- If you edited the template file, the worksheet might report an [error](../../troubleshooting.md#template-changed). Restore the old file, or create a new run.

:::caution[Don't add or delete rows above the current position]

SlideFiller continues by position: after 9 slides, it takes row 10. If you insert a row above, one row appears twice. If you delete a row, one row is skipped. Add new rows at the end.

:::

## When the network is lost {#network}

If your computer loses the network while pictures are downloading, the worksheet saves its finished slides and waits. The row's status is *Waiting for the network*. When the network is back, the work continues on its own.

## When the app is closed unexpectedly {#crashes-and-power-cuts}

Open SlideFiller again. The run is still in **Progress** and is paused. Click **Resume** to continue.

- **Only the app was closed**: no finished slides are lost.
- **The power failed or the computer froze**: you might lose the slides made after the last save, at most about five minutes' worth. Those slides are made again.
