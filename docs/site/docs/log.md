---
title: Log
---

The log says what happened and when. It is the place to look when a slide is not as you expected. Runs, template slides, workbooks, worksheets and rows each have one, in **Progress** and in **Results**.

## Levels of the log

| Log of | What it holds |
|---|---|
| A run | Start, pauses, a lost network, and a summary at the end |
| A template slide | Whether the template could be opened and which slide of it is used, and a summary once all its worksheets are finished |
| A workbook | Whether the file could be opened |
| A worksheet | How many rows were read, columns and placeholders that do not fit, when the presentation was saved, and why it failed |
| A row | Every step: the columns that were tried, downloads and new tries, crop methods, and a summary at the end |

A template or workbook that cannot be opened stops every worksheet that needs it. The reason is told once, in the log of that template slide or workbook.

## Log box

| Part | What it does |
|---|---|
| **Click to expand** | The box shows the last three lines at first. Click it to read all of them |
| **Collapse** | Makes the box small again |
| Number of warnings, number of errors | Go to the next line of that kind. <kbd>Shift</kbd>+click goes backwards |
| **Copy the log** | Copies all lines. The button is there while the box is expanded |
| **Resumed at** … | A line across the log. What is above it happened before the run was resumed |

While something is running, new lines are added by themselves.

## Warnings {#warnings}

A warning means that the result is not what you set up: a text or picture is missing, or the alternative picture took its place. When the first column is blank and the second one has a text, the slide is as you wanted it, so there is no warning. The log still tells both steps.

## Lines about a row

Each line tells one step. `Text` is a placeholder and `Image` a picture shape of the template, with its name behind it. Reasons and figures are in brackets.

| Line | Meaning |
|---|---|
| Started row 5 | |
| Text "Name": taken from column "Name" | Where the text came from |
| Text "Phone": column "Phone" is blank | This column has nothing in this row |
| Text "Phone": moving on to column "Mobile" | The next column has its turn |
| Text "Phone": left empty (no column has a text: "Phone", "Mobile") | A warning: no column had a text |
| Text "Note": follows the conditional block of the template | The cell is blank, and the template says what to show then |
| Image "Photo": trying again in 2 seconds (try 2/5) | The download failed and is tried again |
| Image "Photo": using the picture downloaded before | An earlier row has the same picture |
| Image "Photo": found no face | This crop method did not work, so the next one follows |
| Image "Photo": kept the template picture (…) | A warning: no column gave a usable picture |
| Finished row 5 (slide 5, 3/4 text, 1/1 image, 1 warning, 1.8 seconds) | The slide is finished. 3 of 4 placeholders got their text |

Times are written as day/month/year with the time zone, and numbers with a dot, on every computer.

The number of a row does not count the row of column names, so row 1 is row 2 in Excel when the names are in the first row.

## Log sharing

Click **Copy the log**. It has nothing that is in your cells, not even the links of pictures. It does have the names of your files, worksheets and columns, so read it before you post it somewhere.

The app has a log of its own under **Settings > [Diagnostics](settings.md#diagnostics)**.
