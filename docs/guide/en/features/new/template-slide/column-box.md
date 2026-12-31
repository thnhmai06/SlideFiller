---
title: Column box
sidebar_position: 6
---

The **column box** is where you say which column of the workbook the text or picture comes from. Each placeholder in [step 3](texts.md) and each picture shape in [step 4](pictures/source.md) has one.

![A column box with two chosen columns and suggested columns below it](/img/en/column-box.png)

## How to use it {#how-to-use}

The quickest way is to click a column name below the box, such as **+ Name**. The column is added to the box.

If the column you need isn't there:

1. Click the box. A list of all columns appears.
2. Type a few letters of the column name. You don't need to type accents.
3. Click the column in the list, or press <kbd>Enter</kbd> to take the highlighted column.

<video src="/SlideFiller/docs/en/img/en/columns.mp4" controls muted loop playsinline preload="metadata" aria-label="Add a column, add a backup column, drag to reorder, and then remove a column"></video>

## Parts {#parts}

| No. | Part | What it does |
|---|---|---|
| 1 | Chosen columns | The number is the priority order. Click the name to switch to another column, click the number to remove it |
| 2 | Typing space | Type to find a column |
| 3 | Suggested columns | Up to eight unused columns. Click one to add it |

The list holds the columns of every worksheet you chose in [step 2](data.md). Columns with the same name as the placeholder or picture shape come first.

## Several columns in one box {#several-columns}

Add a second column when you want a backup. For each row, SlideFiller checks the columns in number order and uses the first one with usable content. The columns aren't joined together.

For example, the placeholder *Display name* has two columns: **1. Nickname**, **2. Name**.

| Nickname | Name | On the slide |
|---|---|---|
| Laura | Laura Bennett | Laura |
| *(blank)* | Marcus Reed | Marcus Reed |

To join two columns, such as *First name* and *Last name*, put two placeholders next to each other on the slide: `{{{First name}}} {{{Last name}}}`.

Several columns also help when worksheets use different names. One worksheet has the column *Phone* and another has *Mobile*: add both, and either worksheet can fill the text.

## Reorder, replace, and remove columns {#changes}

| To | With the mouse | With the keyboard |
|---|---|---|
| Change the order | Drag a column to a new place | Select a column with <kbd>←</kbd> <kbd>→</kbd>, then press <kbd>Alt</kbd>+<kbd>←</kbd> or <kbd>Alt</kbd>+<kbd>→</kbd> |
| Switch to another column | Click the column name and type | Select the column and press <kbd>Enter</kbd> |
| Remove one column | Click the number of the column | Select the column and press <kbd>Delete</kbd> |
| Remove several columns | Drag from an empty spot to select them, then press <kbd>Delete</kbd> | Hold <kbd>Shift</kbd> while you press the arrow keys, then press <kbd>Delete</kbd> |

## Keyboard shortcuts {#shortcuts}

On macOS, use <kbd>Cmd</kbd> instead of <kbd>Ctrl</kbd>, except in <kbd>Ctrl</kbd>+<kbd>Space</kbd>.

| Key | What it does |
|---|---|
| <kbd>Enter</kbd> or <kbd>,</kbd> | Take the column highlighted in the list |
| <kbd>Tab</kbd> | Take the highlighted column, if you've typed something. If not, go to the next box |
| <kbd>↑</kbd> <kbd>↓</kbd> | Move through the list |
| <kbd>Ctrl</kbd>+<kbd>Space</kbd> | Open the list |
| <kbd>Esc</kbd> | Close the list, clear the selection, or keep the old name while you're replacing a column |
| <kbd>←</kbd> <kbd>→</kbd> | Select the column next to this one |
| <kbd>Ctrl</kbd>+<kbd>←</kbd> <kbd>→</kbd> | Skip over a whole column |
| <kbd>Home</kbd> <kbd>End</kbd> | Go to the start or end of the box |
| <kbd>Ctrl</kbd>+<kbd>A</kbd> | Select all columns in the box |
| <kbd>Backspace</kbd> | Select the column before the cursor, press again to remove it |
| <kbd>Ctrl</kbd>+<kbd>Backspace</kbd> | Remove the column before the cursor right away |

The **Typing tips** button in steps 3 and 4 opens a summary of these actions in the app.

## Special cases {#special-cases}

- The column name you type must exist in one of the chosen worksheets. The app doesn't accept other names.
- If you type a full column name and click outside the box, the column is added too.
- Uppercase and lowercase letters in column names are treated as the same.
- When every column is already in the box, you can't type any more.

## Messages {#messages}

| Message | What to do |
|---|---|
| This column has already been added | You can add each column to a box only once |
| No chosen worksheet has this column | Check the column name, or choose more worksheets in [step 2](data.md). If the column is already in the box, it may have been renamed in the workbook |
