---
title: Run bar
sidebar_position: 4
---

The **run bar** is at the bottom of the window. It shows how many files the run will make, what's left to fix, and has the button to start.

![The run bar with problems left](/img/en/run-problem.png)

![The run bar when it's ready](/img/en/run-ready.png)

## Parts {#parts}

| Number | Part | What it's for |
|---|---|---|
| 1 | Totals | The number of template slides, presentations and slides that will be made |
| 2 | Warning count | [Go to each place worth checking](#warnings-and-problems) |
| 3 | Problem count | [Go to each place you have to fix](#warnings-and-problems) |
| 4 | **Run** | [Start the run](#run-button) |

## Go to warnings and problems {#warnings-and-problems}

Click a count to go to the first place. The app opens the right template slide and step. Click again to go to the next place, and hold <kbd>Shift</kbd> while you click to go back.

- **Problems** have to be fixed before you can run.
- **Warnings** don't stop you from running, but the result might not be what you want.

## Start the run {#run-button}

Click **Run** or press <kbd>Ctrl</kbd>+<kbd>Enter</kbd> (<kbd>Cmd</kbd>+<kbd>Enter</kbd> on macOS).

1. The app reads and checks the files one last time. Meanwhile, you can look but not edit.
2. If the save folder already has files with the same names, the app asks [whether to replace them](#overwrite).
3. The run starts, and the app switches to [Progress](../progress/index.md).
4. The **New** tab is emptied. You can set up the next run right away, without waiting for this one to finish.

### When the Run button is unavailable {#run-disabled}

- There are problems you haven't fixed.
- The app is reading files.
- There's no presentation to make yet.

### When you click Run and nothing starts {#run-stops}

Something changed since the last check, for example a file was just deleted. The problem count on the run bar shows this. Click the count to go to the place to fix. If a box holds something invalid, the app takes you to it.

If sending the run fails, a red message shows under the template slide list. Your setup stays, so you can try again.

## Replace old files {#overwrite}

The question *Replace … existing presentations?* appears when the save folder already has files with the same names.

- **Replace**: the old files are lost as soon as the first slides of the new files are saved. You can't get them back.
- **Cancel**: nothing happens. Choose another [save folder](run-info.md#save-folder) if you want to keep the old files.
