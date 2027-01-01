---
title: Frequently asked questions
sidebar_position: 8
---

## Do I need PowerPoint or Excel? {#do-i-need-powerpoint-or-excel}

SlideFiller runs without Microsoft Office. You need a program to make the `.pptx` template file, which can be PowerPoint, LibreOffice, or Google Slides.

## Are my files uploaded? {#are-my-files-uploaded}

No. Everything happens on your computer. SlideFiller goes online only to download pictures from the links in your workbook, to look for new versions on GitHub, and to show the photos of the authors in **About**.

## How many slides can I make? {#how-many-slides-can-i-make}

A run of tens of thousands of slides works. PowerPoint becomes slow when it opens very large files, so split the data over several worksheets to get smaller files.

## Can one row make several slides? {#can-one-row-make-several-slides}

Not in one presentation, where each row makes one slide.

If each person needs two different slides, add two template slides to the run and use the same workbook. You get two presentations. Use [**Copy to…**](features/new/template-slides.md#copy) so you don't have to set it up twice.

## Can several worksheets go into one presentation? {#can-several-worksheets-go-into-one-presentation}

No. Collect the rows in one worksheet before the run, or merge the files in PowerPoint after the run.

## Why does `{{{Name}}}` still appear on my slides? {#why-does-name-still-appear-on-my-slides}

Usually the braces don't match, or the placeholder is in the notes. See [When braces are still on the slide](features/prepare/template.md#unreplaced-text).

## Why does a preview look different from PowerPoint? {#why-does-a-preview-look-different-from-powerpoint}

SlideFiller draws the pictures itself, without PowerPoint. Fonts your computer doesn't have are replaced with [another font](features/settings.md#fallback-font), and some things, such as SmartArt, might not show. The presentations you create aren't affected.

## Why was the wrong part of a photo cut off? {#why-was-the-wrong-part-of-a-photo-cut-off}

Change the [crop methods](features/new/template-slide/pictures/crops/index.md) of that picture shape. The [log of the row](features/progress/log.md#lines-about-a-row) shows whether a face was found.

## Can I stop partway and continue tomorrow? {#can-i-continue-tomorrow}

Yes. Click **Pause**, or close the app. The next day, open it again and click **Resume** in [Progress](features/progress/controls.md). Don't move the workbook or the template file in the meantime.

## Where does the app keep its data? {#where-does-the-app-keep-its-data}

In a folder next to the app. See [Where your data is saved](install.md#data). You can open this folder from **Settings > Diagnostics**.

## Report a bug {#bug-reports}

1. Open **Settings > Diagnostics** and click [**Export logs**](features/settings.md#diagnostics).
2. Open **About** and click **Report an issue**. You need a GitHub account.
3. Write what you did, what you expected, and what happened.
4. Attach the log file. If you can, also attach a small template file and workbook that cause the problem.

Bug reports are public, so remove personal data from the files first.
