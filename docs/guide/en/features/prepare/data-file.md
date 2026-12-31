---
title: Workbook
sidebar_position: 1
---

A **data file (workbook)** is a spreadsheet with the content that goes onto the slides. Each worksheet in it becomes one presentation, and each row becomes one slide.

## Supported files {#supported-files}

| File | Notes |
|---|---|
| `.xlsx`, `.xls`, `.xlsb`, `.xltx` | Excel files |
| `.csv`, `.tsv` | Text files. Each counts as one worksheet named after the file |

Save files with macros (`.xlsm`) as `.xlsx` first. With Google Sheets, choose **File > Download > Microsoft Excel (.xlsx)**.

Excel files with a password work too. SlideFiller [asks for the password](../new/template-slide/data.md#workbook-with-a-password) when you add the file.

## Worksheet layout {#worksheet-layout}

Put the column names in the first row. Each row below is one slide.

| Name | Role | City | Photo |
|---|---|---|---|
| Laura Bennett | Product Designer | Lisbon | `https://example.com/laura.jpg` |
| Marcus Reed | Illustrator | Dublin | `https://example.com/marcus.jpg` |

This table makes a presentation with two slides.

To avoid problems:

- **Don't put a title above the column names.** SlideFiller takes the first row with content as the column names. A line such as "Staff list 2026" at the top would be read as a column name.
- **Give each column a different name.** If two columns have the same name, only the first is used. Upper and lower case count as the same.
- **Name every column you need.** You can't choose a column without a name.
- **Don't leave empty rows in the middle.** An empty row in the middle of the table also makes a slide, and that slide has no content. Empty rows at the end are skipped.
- **Don't merge cells.** When cells are merged, only the first one has content. The other rows count as empty.

:::caution[Hidden rows and worksheets are still used]

SlideFiller also reads rows, columns and worksheets that you've hidden or filtered out in Excel. Delete the rows you don't need, or [choose the rows](../new/template-slide/data.md#row-selection) in step 2.

:::

## Split into several presentations {#several-presentations}

Put each group in its own worksheet. For example, `Staff.xlsx` has the worksheets *Design* and *Support*, so you get `Design.pptx` and `Support.pptx`.

## Text cells {#text-cells}

SlideFiller takes the text as Excel shows it in the cell, including number and date formats. If you want the slide to show `1,250.00 €`, format the cell that way in Excel.

| The cell holds | On the slide |
|---|---|
| Text | That text, including line breaks |
| A number or date | As the cell format shows it |
| Nothing | The placeholder disappears. See [When a cell is empty](../new/template-slide/texts.md#how-text-is-filled) |
| An error such as `#N/A` | Counts as an empty cell |
| `Figma, Sketch, Blender` | That line of text, or [a list](template.md#lists) if the template asks for one |

Decimal separators and month names follow the regional settings of the computer that runs SlideFiller, as in Excel. The same file can give `1,5` on one computer and `1.5` on another.

### Cells with formulas {#formulas}

SlideFiller takes the result saved in the file and doesn't recalculate it. Some programs save formulas without their results, and those cells are read as empty. Open the file in Excel and save it once to fix this.

### A CSV file shows the wrong accented characters {#csv-encoding}

Save the file with **UTF-8** encoding. In Excel, choose **File > Save As > CSV UTF-8 (Comma delimited)**.

## Picture cells {#picture-cells}

Write the address of the picture in the cell. A picture inserted into the cell in Excel can't be read.

| The cell holds | Example | Condition |
|---|---|---|
| A link to a picture | `https://example.com/laura.jpg` | Opening the link in a browser must show the picture itself, not a web page with the picture |
| A Google Drive link to a file | `https://drive.google.com/file/d/…` | Shared as *Anyone with the link* |
| A Google Drive link to a folder | `https://drive.google.com/drive/folders/…` | Shared the same way. The first file in the folder is used |
| A path on your computer | `D:\Photos\laura.jpg` | A full path, and [**Allow pictures from this computer**](../new/run-info.md#picture-paths-on-this-computer) is on |

Google Drive is the only storage service whose share links work directly. With other services, you need a link that opens the picture itself.

A path such as `photos\laura.jpg` isn't a full path, so it doesn't work.

:::tip[Pictures in a folder on your computer]

In Excel, you can make a column of paths with a formula. If each picture file is named after the employee ID in column A, write `="D:\Photos\"&A2&".jpg"` and drag it down to every row.

:::

The picture types you can use are listed on the [Picture source](../new/template-slide/pictures/source.md#formats) page.
