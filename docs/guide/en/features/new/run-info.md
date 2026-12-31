---
title: Run information
sidebar_position: 1
---

The top part of the **New** tab holds what applies to the whole run: the name, where to save and the file format.

![The four items of the run information](/img/en/run-info.png)

## Parts {#parts}

| Number | Part | At first |
|---|---|---|
| 1 | [**Run name**](#run-name) | The name of the first template file |
| 2 | [**Save folder**](#save-folder) | Empty, you have to choose |
| 3 | [**File format**](#file-format) | `.pptx` |
| 4 | [**Allow pictures from this computer**](#picture-paths-on-this-computer) | Off |

Point at the (i) next to an item to read a short explanation.

## Run name {#run-name}

The name helps you tell runs apart in **Progress** and **Results**. It doesn't affect the names of the files that are made.

If you don't type anything, the run takes the name of the first template file. If that name is taken, the app adds (2), (3)… at the end. To go back to this automatic name, clear the box.

A name can be up to 100 characters. Two runs can't have the same name, and upper and lower case count as the same. To use a name again, [delete the old run](../results.md#deletion) first.

## Save folder {#save-folder}

Click **Choose…** and pick a folder, or type a full path such as `D:\Slides`. If the folder doesn't exist, the app creates it. You can also paste a path copied from File Explorer. Quotation marks at both ends are removed.

Inside this folder, SlideFiller creates a subfolder for each template file and each data file. See [Where files are saved](template-slide/results.md#where-files-go).

When a path can't be used, the reason shows right under the box:

| Message | Cause |
|---|---|
| Choose a save folder | The box is empty |
| Enter a full path | The beginning is missing, such as `Slides\May` instead of `D:\Slides\May` |
| A path cannot contain `< > " \| ? *` | The path has one of these characters, or a colon that isn't right after the drive letter |
| A folder or file name cannot end with a space or a dot | Windows drops these characters, so the folder would get another name |
| Windows does not allow the name … | Names such as `CON` and `NUL` are reserved for Windows |
| A folder or file name is longer than 255 characters | A folder name is too long |
| Cannot write to this folder | You don't have permission to write there, or the drive isn't connected |

## File format {#file-format}

| Format | When you open the file |
|---|---|
| `.pptx` | Opens for editing like a normal presentation |
| `.ppsx` | Starts as a slide show. To edit it, open the file from inside PowerPoint |

All files of a run have the same format.

## Allow pictures from this computer {#picture-paths-on-this-computer}

Turn this on if the picture column of your data file holds paths such as `D:\Photos\laura.jpg`. When it's off, only web links are used.

It's off at first for safety. A data file from someone else could hold paths to your private pictures, and those pictures would end up on slides without you knowing. Turn it on only when you know the data file well.

The [alternative picture](template-slide/pictures/source.md#fallback) is one you choose yourself, so it doesn't need this setting.
