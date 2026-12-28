---
title: Data
---

In step 2, **Data**, you choose the workbooks for the template slide, and which of their worksheets and rows become slides. How a workbook should look is described in [Workbook preparation](prepare-workbook.md).

![Step 2 with a workbook, its two worksheets and a preview of the rows](/img/en/step-2.png)

The line of the closed step shows how many worksheets are chosen and how many rows they give.

## Workbooks

Click **Add workbook** and choose one or more files, or drag them into the window. If other template slides of the run already have workbooks, the button opens a list of those, marked **loaded**. **Choose another file…** at its end opens the file dialog. Files that are not workbooks are skipped, and a notice tells you so.

The same workbook can be used for several template slides. It is read only once, and you type its password only once. The worksheets and rows are chosen separately for each template slide.

**Search workbooks** narrows the list down, and a long list scrolls. Click a workbook to open or close it; one is open at a time. The bin takes it out of the template slide. The file stays on your computer.

### File of a workbook

An open workbook starts with **Workbook file path**. You can type another path; <kbd>Enter</kbd> applies it and <kbd>Esc</kbd> brings the old one back.

- **Open file** opens the workbook in Excel, or whatever program opens such files.
- **Open folder** shows where it is.
- **Change** picks another file. The chosen worksheets and rows of the workbook are lost, so you are asked first if you changed them. The replacements stay.
- **Try again** appears when the file could not be read, for example because another program has it locked.

### Workbook with a password

A field for the password appears instead of the worksheets. The eye shows what you type. **Unlock** reads the file.

If you close the app before you start the run, you have to type the password again.

Once a run has started, its password is stored with it, in readable form, in the data folder of the app. It is needed to resume the run after a restart. Delete the run from **Results** when you no longer need it.

## Separator

Only for `.csv` and `.tsv` files. It is the character between the columns: comma, semicolon, tab or pipe (`|`). **Detect automatically** is right nearly always. If the preview shows everything in one column, choose the character yourself.

## Worksheet choice

- The **checkbox** of a worksheet takes it into the run. In a new workbook all of them are chosen. Each one makes one presentation.
- **Select all** takes or leaves out all of them. During a search it reads **Select all results** and applies to those in sight.
- **Search worksheets** narrows the list down. What you chose outside the search stays chosen.

The line of each worksheet shows its number of rows, the rows to use, and what comes out: the number of slides, **Skipped**, or **Invalid filter**.

## Rows to use {#row-selection}

| Choice | Fields | What it uses |
|---|---|---|
| **All** | | Every row |
| **Range** | **From**, **To** | From one row to another, for example 11 to 20 |
| **Parts** | **Part**, **Number of parts** | One of several equal parts, for example part 2 of 4 |

Rows are counted without the row of column names, so row 1 is the first row of data. **To** may be larger than the number of rows; the run then ends with the last one.

*Parts* is useful for sharing a long list between computers: each one takes another part of the same workbook.

## Preview

**Preview** opens a table under the worksheet. Above it you read which rows are used, for example *Uses rows 11 to 20 (total: 54)*. The table shows the first 20 of them, with their row numbers. Columns you use in step 3 or 4 are marked.

## Notices about a worksheet

| Notice | What to do |
|---|---|
| The data of this worksheet is not used in step 3 or step 4 | None of its columns is assigned anywhere. Assign one, or leave the worksheet out |
| Only one column was read | Choose another **Separator** |
| The first row does not look like a row of column names | Most columns have no name. Remove titles above the names |
| Several columns are named … | Only the first is used. Rename the others if you need them |
| No content in this range | The range starts after the last row, so no file is made |
| This worksheet has no content | No file is made for it |
