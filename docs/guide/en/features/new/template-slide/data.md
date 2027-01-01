---
title: 2. Data
sidebar_position: 2
---

In step 2, **Data**, you add data files (workbooks), and then choose which worksheets and rows become slides. Each chosen worksheet creates one presentation, and each row creates one slide.

How to lay out a workbook is described on [Workbook](../../prepare/data-file.md).

![Step 2 with a workbook, two worksheets, and the preview](/img/en/step-2.png)

## How to use it {#how-to-use}

1. Click **Add workbook** and choose a file, or drag the file into the window.
2. Clear the check box of each worksheet you don't need. At first, all worksheets are selected.
3. If you need only part of the list, choose **Range** or **Parts** on that worksheet.
4. Click **Preview** to make sure the rows and columns are right.

## Parts {#parts}

| No. | Part | What it does |
|---|---|---|
| 1 | **Add workbook** | [Add one or more files](#workbooks) |
| 2 | **Workbook file path** | [View or change the file](#file-of-a-workbook) |
| 3 | **Select all** and **Search worksheets** | [Choose many worksheets quickly](#worksheet-choice) |
| 4 | Worksheet check box | Include or skip the worksheet |
| 5 | **Rows to use** | [Choose rows](#row-selection): **All**, **Range**, or **Parts** |
| 6 | **Preview** | [View the first rows](#preview) that will be used |

When this step is closed, its title row shows how many worksheets are chosen and how many rows are used, such as *02/03 worksheets · 54 rows*.

## Add a workbook {#workbooks}

Click **Add workbook**. You can choose several files at once.

If another template slide in the run already uses a workbook, this button opens a list of those files so you can pick one again quickly. Click **Choose another file…** at the bottom of the list to find another file on your computer.

One workbook can serve several template slides. You choose worksheets and rows for each template slide separately, and you enter the password only once.

With several files:

- Click a file name to open or close it. Only one file is open at a time.
- Type in **Search workbooks** to shorten the list.
- Two files with the same name also show their folder names so you can tell them apart.

The trash button removes the file from the template slide. The file on your computer stays. If you've chosen worksheets or rows, the app asks you to confirm first.

### Workbook file path {#file-of-a-workbook}

| Part | What it does |
|---|---|
| Path box | Type another path and press <kbd>Enter</kbd>. Press <kbd>Esc</kbd> to get the old path back |
| **Open file** | Open the file in Excel, or in the program that opens this type of file on your computer |
| **Open folder** | Open the folder that holds the file |
| **Change** | Choose another file to replace this one |
| **Try again** | Read the file again. This button appears only when the file couldn't be read |

When you change to another file, your choice of worksheets and rows is lost. The columns assigned in steps 3 and 4 stay.

### A workbook with a password {#workbook-with-a-password}

The app asks for the password instead of showing the worksheets. Type the password and click **Unlock**, or press <kbd>Enter</kbd>. The eye button shows what you typed. If the app says that the connection was lost, click **Unlock** again: what you typed stays.

If you close the app before the run starts, you need to enter the password again next time.

:::caution[The password is saved with the run]

When the run starts, the password is saved in readable form in the data folder of the app. The app needs it to continue after a restart. When you no longer need the run, delete it from [Results](../../results.md).

:::

### Separator {#separator}

This part appears only for `.csv` and `.tsv` files. The separator is the character between columns: comma, semicolon, tab, or pipe (`|`).

At first it's **Detect automatically**, and you usually don't need to change it. If the preview puts everything in one column, choose the character yourself.

## Choose worksheets {#worksheet-choice}

Select the check box of a worksheet to include it, or clear it to skip it. On the right is the number of slides to create, or *Skipped*.

- **Select all** selects or clears every worksheet.
- **Search worksheets** shortens the list by name. While you search, the button above changes to **Select all results** and applies only to the worksheets shown.

Worksheets that are hidden in Excel are in the list too, and are selected like the others. Clear the ones you don't need.

## Rows to use {#row-selection}

| Choice | Boxes | What's used |
|---|---|---|
| **All** | None | Every row. This is the choice at first |
| **Range** | **From**, **To** | The rows from one number to the other |
| **Parts** | **Part**, **Number of parts** | One of several equal parts |

The row of column names isn't counted. Row 1 is the first row of data, which is row 2 in Excel if the column names are in row 1.

**Range example.** The list has 54 people. From 11 to 20 takes 10 people. From 50 to 100 takes 5 people, because the list ends at 54.

**Parts example.** Four coworkers share a long list. Each one opens the same workbook on their own computer, sets **Number of parts** to 4, and then sets **Part** to 1, 2, 3, or 4. Nobody does the same row as someone else.

The line below shows exactly which rows are used, such as *Uses rows 11 to 20 (total: 54).*

## Preview {#preview}

Click **Preview** on a worksheet to see the first 20 of the rows that are used. Columns assigned in step 3 or step 4 are highlighted. Long cells are cut off. Point to a cell to read all of it.

The table updates when you change the row choice, or when the file is read again.

## When you edit the workbook in Excel {#changed-files}

Save the file in Excel and go back to SlideFiller. The app reads the file again and shows *Reloaded 1 workbook after recent changes*. Your choices are kept by worksheet name.

- A new worksheet is selected only if all worksheets were selected before.
- A renamed worksheet counts as a new one, so its row choice goes back to **All**.
- A file that shows an error isn't read again automatically. Click **Try again**.

## Messages {#notices-about-a-worksheet}

| Message | What it means and what to do |
|---|---|
| There is no data to continue with | There's no file, no worksheet is chosen, or no worksheet has rows. You must fix it before the run can start |
| Invalid filter | A number box is empty, the first number is larger than the second, or **Part** is larger than **Number of parts**. You must fix it before the run can start |
| The data of this worksheet is not used in step 3 or step 4 | There's a placeholder or picture shape that no column of this worksheet fills, while another worksheet can. Add a column of this worksheet to the [same box](column-box.md#several-columns), or clear the worksheet |
| Only one column was read | Choose another [separator](#separator) |
| The first row does not look like a row of column names | Half or more of the columns have no name. Usually there's a title line above the row of column names. Delete that line in Excel |
| Several columns are named … | Only the first column is used. Rename the others if you need them |
| No content in this range | The range you chose is after the last row. No file is created from this worksheet |
| This worksheet has no content | The worksheet is empty. No file is created from it |
| The file does not exist or cannot be reached | Put the file back, or click **Change** to choose the file in its new place |
| The file is locked by another program | Close the file in the other program and click **Try again** |
| Cannot read this file | The file is damaged or is the wrong type. Open it in Excel and save it as `.xlsx` |
