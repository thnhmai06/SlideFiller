---
title: Template file
sidebar_position: 2
---

A **template file** is an ordinary PowerPoint file. For each row of data, SlideFiller copies one slide of this file, then replaces the text and pictures on the copy.

![A template slide with four placeholders and a round picture](/img/en/template.png)

## Supported files {#supported-files}

`.pptx` and `.potx`. SlideFiller doesn't accept files with macros (`.pptm`) or files with a password.

## How to make a template {#template-slide}

1. Design the slide in PowerPoint the way you want it, with sample content.
2. Replace each piece of text that changes with a [placeholder](#text-placeholders), for example change *Laura Bennett* to `{{{Name}}}`.
3. Insert any picture where you want a [picture](#pictures).
4. Name those pictures.
5. Save the file.

The file can have several slides. You choose which slide to use in the app, and one run can use several slides.

## Text placeholders {#text-placeholders}

A **placeholder** is a name inside three pairs of curly braces, such as `{{{Name}}}`. When the run works, the whole thing is replaced with content from the data file.

- Names that match your column names make setup faster, but they don't have to match.
- Names can have accented characters and spaces.
- Keep a placeholder on one line. Braces and a name broken over two lines or two paragraphs are ordinary text and stay on the slide. A `{{!note}}` is the exception: it can run over several lines and paragraphs, and still shows nothing.
- Upper and lower case count as the same.
- Two pairs of braces, as in `{{Name}}`, also work and give the same result.

**Format.** Format a placeholder like normal text. The filled-in content takes the font, size and color of the first letter of the name. You can put other text before and after it, for example `Hello {{{Name}}}!`.

**Where you can put placeholders:**

| Works | Doesn't work |
|---|---|
| Text boxes, shapes | Layouts and the slide master |
| Table cells | Series names and category names of charts |
| SmartArt | Alt text of pictures |
| Titles, labels and text boxes of charts | |
| Slide notes, when [**Replace in notes too**](../new/template-slide/texts.md#notes) is on | |

## Pictures {#pictures}

Insert any picture where you want one. SlideFiller keeps only its position, size and shape, so any picture will do.

- **For a round picture**, click the picture, choose **Picture Format > Crop > Crop to Shape**, and pick the circle.
- **A shape filled with a picture** works too.
- **Name your pictures** so you can tell them apart in the app. Open **Home > Arrange > Selection Pane**, double-click a name such as *Picture 7*, and type a new one, such as *Photo*.
- **Pictures with the same name** on a slide get the same picture.

The picture that's already in the template shows on the slides of rows without a picture. So use a neutral one, such as a gray silhouette.

## What stays on the slides {#content-of-the-made-slides}

Each slide is a full copy. The layout, animations, charts, SmartArt and notes all stay, and you can go on editing in PowerPoint. Two things are left out:

- comments
- links to other slides in the template file, because the new file doesn't have those slides. You see a [warning](../../troubleshooting.md#slide-links-removed). Links to websites stay.

## Content that changes with the data {#placeholder-syntax}

This part is for templates that need more than text replacement. Most templates need only `{{{Name}}}`, and you can skip it.

Placeholders are written as in [Mustache](https://mustache.github.io/mustache.5.html), a common way to write templates. SlideFiller supports only what this table shows.

| Write | Result |
|---|---|
| `{{{Name}}}` | The content of the cell |
| `{{#Name}}…{{/Name}}` | The part in between, shown only when the cell has content |
| `{{^Name}}…{{/Name}}` | The part in between, shown only when the cell is empty |
| `{{!note}}` | Nothing. It's a reminder for yourself |

The opening and closing of a part have only two pairs of braces. If you write three, the part isn't hidden.

### Show or hide a part {#conditional-text}

Say you want to write *Call 0912 345 678*, and *No phone number* for people who don't have one:

```text
{{#Phone}}Call {{{Phone}}}{{/Phone}}{{^Phone}}No phone number{{/Phone}}
```

| *Phone* cell | On the slide |
|---|---|
| 0912 345 678 | Call 0912 345 678 |
| *(empty)* | No phone number |

In the app, `Phone` is one placeholder however often you write it, and you assign the column once.

Every cell is text, and SlideFiller fills it in as it is, except for spaces at its start and end. A cell with commas, such as `12 Main St, Lisbon`, stays one piece of text. `0`, `FALSE` and `No` count as content too, so clear the cell when you want to hide the part.

## When braces are still on the slide {#unreplaced-text}

If you open a slide that was made and still see `{{{Name}}}`, check in this order:

1. **Is a column assigned to the name?** Without one, the placeholder stays as you wrote it, also inside a part, and a part with such a name keeps `{{#Name}}` and `{{/Name}}` and shows what is between them. The log [warns of it](../../troubleshooting.md#placeholder-unbound).
2. **Are the braces complete and matching?** If a part has `{{#Name}}` but no `{{/Name}}`, the whole text box is left as it is.
3. **Is the placeholder broken over two lines or paragraphs?** Put it on one line.
4. **Is the placeholder in the notes?** Turn on [**Replace in notes too**](../new/template-slide/texts.md#notes) in step 3.
5. **Is the placeholder in a layout or the slide master?** Move it to the slide itself.
