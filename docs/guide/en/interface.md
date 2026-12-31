---
title: User interface
sidebar_position: 4
---

This page covers what you find everywhere in the app: the top bar, closing the window, notifications, and keyboard shortcuts. Each tab has its own page under [Features](features/index.md).

![The main window of SlideFiller](/img/en/interface.png)

## Parts {#parts}

| No. | Part | Use it to |
|---|---|---|
| 1 | [**New**](features/new/index.md) | Set up a run |
| 2 | [**Progress**](features/progress/index.md) | Follow runs that aren't finished. The number is how many there are |
| 3 | [**Results**](features/results.md) | Review finished runs. A dot shows when there are new results |
| 4 | Theme button | Switch between **Light**, **Dark**, and **System**. **System** follows your computer's setting |
| 5 | Documentation button | Open this documentation in your browser |
| 6 | About button | Open [About](features/about.md). A dot shows when there's an update |
| 7 | Settings button | Open [Settings](features/settings.md) |

## When you open the app {#opening}

The app opens on **Progress** if a run isn't finished, and on **New** otherwise. Click or press any key to skip the opening screen.

If you open SlideFiller again while it's running, the existing window comes to the front. The app doesn't run twice at the same time.

If you see *SlideFiller cannot save in its current location*, see [this section](troubleshooting.md#cannot-save-here).

## Close the window and quit {#closing}

By default, closing the window quits the app. The run in progress is paused, and the finished slides are saved. The next time you open the app, click **Resume** in **Progress**.

To keep a run going after you close the window, turn on **Close to tray** in [Settings](features/settings.md#appearance). On macOS, the setting is **Close to Dock**.

| To | Windows, Linux | macOS |
|---|---|---|
| Open the window again | Click the icon in the system tray, or select **Show window** in its menu | Click the icon in the Dock |
| Quit completely | Select **Quit** in the tray menu | Press <kbd>Cmd</kbd>+<kbd>Q</kbd> |

The **system tray** is the row of small icons next to the clock. Its menu also has items that take you straight to each tab, **Settings**, and **About**.

## Progress while the window is hidden {#title}

During a run, the window title shows how many slides are done, for example *120/540 (22%) - SlideFiller*. The icon on the taskbar or Dock also has a progress bar.

## Notifications {#notifications}

The app sends notifications only while you're in another window:

- A run is finished, or ended with errors.
- The first worksheet of a run fails. The other worksheets continue.
- A new version is available.
- The app keeps running in the tray or Dock after you close the window. This notification appears only the first time you close it.

Click a notification to go to the run or worksheet. If you don't see notifications, check that your operating system allows SlideFiller to send them.

## Dialog boxes {#dialogs}

Close a dialog box with the × button, the <kbd>Esc</kbd> key, or a click on the dark area around it. For a confirmation question, all three mean *no*.

## Keyboard shortcuts {#keyboard-shortcuts}

On macOS, use <kbd>Cmd</kbd> instead of <kbd>Ctrl</kbd>, and <kbd>Option</kbd> instead of <kbd>Alt</kbd>.

| Keys | Action | Where |
|---|---|---|
| <kbd>Ctrl</kbd>+<kbd>1</kbd>, <kbd>2</kbd>, <kbd>3</kbd> | Open **New**, **Progress**, **Results** | Everywhere |
| <kbd>Ctrl</kbd>+<kbd>,</kbd> | Open **Settings** | Everywhere |
| <kbd>Esc</kbd> | Close a dialog box, clear the search box, stop selecting | Everywhere |
| <kbd>Ctrl</kbd>+<kbd>Enter</kbd> | [Start the run](features/new/run-bar.md#run-button) | New |
| <kbd>Alt</kbd>+<kbd>↑</kbd>, <kbd>↓</kbd> | Move a [crop method](features/new/template-slide/pictures/crops/index.md#changes) | New |
| <kbd>Alt</kbd>+<kbd>↑</kbd>, <kbd>↓</kbd> | Move a row in the [queue](features/progress/controls.md#order-and-priority) | Progress |
| <kbd>Ctrl</kbd>+<kbd>A</kbd> | [Select everything shown](features/progress/controls.md#several-at-once) | Progress, Results |
| <kbd>Shift</kbd>+click the number of warnings, errors, or problems | Go back to the previous one | Everywhere |

The column box and the Preview window have their own shortcuts. See [Column box](features/new/template-slide/column-box.md#shortcuts) and [Preview window](features/new/template-slide/template/preview.md#shortcuts).
