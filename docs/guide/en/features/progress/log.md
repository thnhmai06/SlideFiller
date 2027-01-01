---
title: Log
sidebar_position: 5
---

The **log** (the box is named **Log** in the app) records what happened and when. Look here when a slide isn't what you expected. The box is at every level of the run tree, in both **Progress** and **Results**.

## Which log to read {#levels-of-the-log}

| You want to know | Read the log of |
|---|---|
| Why this slide is missing a picture or text | That [row](rows.md) |
| Why a worksheet failed, which column doesn't match | The worksheet |
| Why the workbook couldn't be opened | The workbook |
| Why the template file couldn't be opened | The template slide |
| When the run started, paused, or lost the network, and the summary | The run |

A template file or workbook that can't be opened stops every worksheet that needs it. The reason is written only once, in the log of that file.

## Parts {#log-box}

![The expanded log box](/img/en/log.png)

| No. | Part | Use it to |
|---|---|---|
| 1 | **Copy the log** | Copy all lines. This button appears only when the box is expanded |
| 2 | **Collapse** | Shrink the box to the last three lines. Click the box to expand it again. The log of a row has no such button: click the row again to close it |
| 3 | Lines | The time, then the text. During a run, new lines appear on their own |
|   | Number of warnings and errors | Click to go to the next line of that kind. Hold <kbd>Shift</kbd> and click to go back |

A part without a number shows only when there is something for it.

A divider line **Resumed at …** separates the attempts. After you resume a failed worksheet, the lines of the earlier attempt are dimmed and no longer counted.

## What a warning means {#warnings}

A warning means the slide differs from what you set up: text or a picture is missing, or the alternative picture had to be used.

When the first column is blank and the second column has text, the slide is still what you wanted, so there's no warning. The log still records both steps.

## Lines about a row {#lines-about-a-row}

Each line says one thing. `Text` is a placeholder and `Image` is a picture shape, followed by its name. The reason is in brackets.

| Line | Meaning |
|---|---|
| Started row 5 | |
| Text "Name": taken from column "Name" | The text comes from this column |
| Text "Phone": column "Phone" is blank | The cell in this column is empty |
| Text "Phone": column "Phone" has the error #N/A | The cell has an Excel error. It counts as blank |
| Text "Phone": moving on to column "Mobile" | The next column is tried |
| Text "Phone": left empty (no column has a text: …) | Warning: no column has text |
| Text "Notes": follows the conditional block of the template | The cell is blank, and the template uses it only in [parts that depend on whether a cell is blank](../prepare/template.md#conditional-text) |
| Image "Photo": downloading from column "Photo" | |
| Image "Photo": downloaded (0.8 MB, 1.2 seconds) | |
| Image "Photo": the server answered with error 404 | There's no picture at that address |
| Image "Photo": trying again in 2 seconds (try 2/5) | The download failed, so it's tried again |
| Image "Photo": could not load the picture from column "Photo" (…) | The app gives up on this link. The reason is in brackets, see [Pictures](../../troubleshooting.md#pictures) |
| Image "Photo": cannot use column "Photo" (…) | What the cell leads to can't be used, for example because it's not a picture |
| Image "Photo": waiting for the network | The picture is downloaded when the network is back |
| Image "Photo": downloaded ahead from column "Photo" (55.9 KB, 0.6 seconds) | The picture was fetched while earlier rows were being processed |
| Image "Photo": could not download from column "Photo" (error 404, tried while downloading ahead) | The same, and the link failed |
| Image "Photo": using the picture downloaded before | Another row, or an earlier session, had the same link |
| Image "Photo": cropped … | The crop method that was used. No line if the picture already fits the frame |
| Image "Photo": found no face | This crop method didn't work, so the next one is used |
| Image "Photo": moving on to cropping … | The next crop method is tried |
| Image "Photo": could not crop … (face detection failed) | Face detection doesn't work, so the next crop method is used |
| Image "Photo": could not crop … (the app failed) | A fault in SlideFiller. [Report the bug](../../faq.md#bug-reports) |
| Image "Photo": used the alternative picture (…) | Warning: no column has a usable picture |
| Image "Photo": kept the template picture (…) | Warning: no column has a usable picture, and there's no alternative picture |
| Finished row 5 (slide 5, 3/4 text, 1/1 image, 1 warning, 1.8 seconds) | The slide is done. 3 of 4 placeholders have text |

## Lines about a worksheet {#lines-about-a-worksheet}

| Line | Meaning |
|---|---|
| Waiting for its turn | Other worksheets are being processed |
| Read 54 rows | |
| The number of rows changed from 54 to 60 | After a resume: rows were added to or removed from the workbook |
| Text "Name": uses column "Nickname" (the worksheet does not have column "Name") | Another assigned column stands in for the missing one |
| Face detection does not work (the model file cannot be opened), pictures get their next crop | Warning, once per worksheet. [Report the bug](../../faq.md#bug-reports) |
| Replaced the old file "Design.pptx" | The old file in the save folder was overwritten |
| Saved 20/54 slides | A regular save. These slides aren't lost if the computer turns off |
| Found 20 finished slides, Going on from slide 21 | After a resume |
| The finished slides were not found, Starting over from slide 1 | The presentation was deleted or moved during a pause |
| Saved "Design.pptx" (54 slides) | The presentation is complete |

## Send the log to someone {#log-sharing}

Click **Copy the log** and paste it where you need to send it. The log doesn't contain cell content, not even picture links. It does contain your file names, worksheet names, and column names, so read it before you post it in a public place.

To send all logs in one file, use **Export logs** in [Settings > Diagnostics](../settings.md#diagnostics).
