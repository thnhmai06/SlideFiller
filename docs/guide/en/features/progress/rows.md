---
title: Row table
sidebar_position: 4
---

Open a worksheet to see its rows. Each data row is one slide, so this table shows where each slide is and what's wrong.

![The rows of a worksheet](/img/en/rows.png)

## Parts {#parts}

| No. | Part | What it shows or does |
|---|---|---|
| 1 | Slide number | The position in the presentation |
| 2 | **Row …** | The row in the workbook. Click to open the log of the row |
| 3 | Status | [The stage the row is in](#stages) |
|   | Number of warnings | Something isn't as you set it up |
|   | **Go to row** | [Jump to a row](#go-to-row) |

A part without a number shows only when there is something for it.

Row numbers don't count the row of column names. If the column names are in row 1 in Excel, *Row 1* here is row 2 in Excel.

The table has only the rows that became slides and the rows being worked on. Rows whose turn hasn't come aren't shown.

## Row status {#stages}

| Status | Meaning |
|---|---|
| **Waiting** | About to be worked on |
| **Processing** | Copying the slide and filling in the text |
| **Downloading pictures** | Downloading pictures from the internet |
| **Waiting for the network** | Your computer lost the network. The work continues on its own when the network is back |
| **Cropping pictures** | Cropping pictures to fit the shapes |
| **Saving** | The slide is finished and is being written to the file |
| **Done** | The slide is in the presentation |
| **Error** | This row has an error. Open the row to read the reason |

Several rows are worked on together, so you might see a few in progress at once.

## Go to row {#go-to-row}

This box appears when the worksheet has more than 10 rows. Type a row number, and the table scrolls to it. Next to the box is the range of numbers you can type.

| Message | Meaning |
|---|---|
| Row … has not been created yet | The turn of this row hasn't come |
| Only rows … to … exist | The number is outside the rows you chose during setup |

During a run, the table scrolls along with the newest row. Scroll up to look at older rows, and the table stays put. Scroll to the bottom to follow again.
