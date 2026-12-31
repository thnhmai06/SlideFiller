---
title: Template slide list
sidebar_position: 2
---

This list holds the **template slides** of the run. Each template slide is one slide in a PowerPoint file, with its own data and replacement settings.

Most runs need only one template slide. You need more when you want to make several things at once, such as staff cards and certificates for the same list of people.

![The list with two template slides](/img/en/template-slides.png)

## Parts {#parts}

| No. | Part | What it's for |
|---|---|---|
| 1 | **Template slides (n)** | Shows how many template slides there are |
| 2 | **Search template slides** | [Narrow down the list](#search) |
| 3 | [Template slide](template-slide/index.md) | Click to open and set up |
| 4 | Drop area and **Add template file** | [Add template slides](#add) |

## Add template slides {#add}

Drag template files from File Explorer or the Finder into the window, or click **Add template file**. You can add several files at once. A newly added template slide opens at step 1 by itself.

<video src="/SlideFiller/docs/en/img/en/drop-files.mp4" controls muted loop playsinline preload="metadata" aria-label="Dragging a template file and then a data file into the window"></video>

**Use another slide of a file you've added.** Click **Add template file** and choose that file in the list that appears. The app selects the first slide that isn't used yet. A file with all its slides used isn't in the list. To find another file on your computer, click **Choose another file…** at the end.

### Drag a data file into the window {#drop-data}

The data file is added to the open template slide, and that template slide moves to [step 2](template-slide/data.md). You can drop the file anywhere in the window.

If you drop template files and data files together, the template files are added first, then the data files go into the template slide just created.

## Search template slides {#search}

Type a few letters of the file name. You don't need accents or every letter: *tmc* also finds *TeamCard*. Click × or press <kbd>Esc</kbd> to see them all again.

## Copy settings to other template slides {#copy}

When several template slides use the same data, you only need to set it up once.

1. Finish setting up one template slide.
2. Click **Copy to…** on its heading line.
3. Check the template slides that should get the settings, or **Select all**.
4. Click **Copy settings**.

| What's copied | What happens to the receiving template slide |
|---|---|
| Data | The data files, worksheets and chosen rows replace the old data |
| Replace Text, Replace Pictures | The old settings of steps 3 and 4 are all replaced. Placeholders and picture shapes with the same name get the new ones. The others become empty, even if you had set them up |
| **Replace in notes too** | Copied along |

The slide of the receiving template slide doesn't change. If it already has settings, the app asks before overwriting them.

You can click **Copy to…** only when there are at least two template slides and this one already has something to copy. A template slide whose file is still being read or can't be read can't receive settings yet.

## Remove a template slide {#remove}

Click the trash button on the heading line. The data and replacement settings of that template slide are removed with it, so the app asks you to confirm if you've set anything up. The files on your computer stay.

## When you change a file in another program {#changed-files}

When you change a template file or data file and come back to the SlideFiller window, the app reads the file again and tells you. Your settings stay.

A file that shows an error, for example because it can't be found, isn't read again by itself. Click **Try again** on that file.

## Messages {#messages}

These messages disappear by themselves after a few seconds.

| Message | Meaning |
|---|---|
| Open or add a template slide first | You dropped a data file while no template slide was open |
| Every slide of … is in use | This template file has no slide left to add. In one run, each slide is used only once |
| Skipped … files that are not templates or workbooks | A file is of the wrong kind, or there's a folder |
| Skipped … workbooks already in the list | The open template slide already has that file |
| Reloaded … after recent changes | A file was just changed in another program |
