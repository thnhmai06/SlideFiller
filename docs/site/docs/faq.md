---
title: FAQ
---

## Do I need PowerPoint or Excel?

No. You need a program that can edit `.pptx` files to design the template, and that can be another one than PowerPoint.

## Are my files uploaded?

No. Everything happens on your computer. SlideFiller connects to the addresses of the pictures in your workbook and to GitHub for updates.

## How many slides can I make?

Runs of tens of thousands of slides work. PowerPoint itself becomes slow with very large files, so consider splitting the data over several worksheets.

## Can one row make several slides?

Not in one presentation, where a row makes one slide. For two different slides per row, add both template slides to the run and give them the same workbook. You get a presentation for each. **Copy to…** saves you setting it up twice.

## Can several worksheets go into one presentation?

No, each worksheet becomes a file of its own. Put the rows into one worksheet, or merge the files in PowerPoint.

## Why does `{{{Name}}}` still appear on my slides?

The braces in that text box do not match, or it is in the speaker notes and **Replace in notes too** is off. See [Unreplaced text](prepare-template.md#unreplaced-text).

## Why does a preview look different from PowerPoint?

The app draws the preview itself, without PowerPoint, so line breaks, shrunk text and some pictures (EMF, WMF) can look different. A font your computer lacks is replaced by another one. Open the presentation to see how it really looks.

## Why was the wrong part of a photo cut off?

Change the [crop methods](pictures.md#crops) of that picture. The log of the row says when no face was found.

## Where does the app keep its data?

In a folder beside the app. **Settings > Diagnostics** shows and opens it. See also [Data folder](install.md#data).

## Bug reports

Open **About** and click **Report a bug**. Write what you did, what you expected and what happened. The [exported logs](settings.md#diagnostics) help, and so does a small template and workbook that show the problem. For a problem with how the app looks, add a screenshot. Reports are public, so remove personal data first.
