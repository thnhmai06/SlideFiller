---
title: Picture source
sidebar_position: 2
---

**Picture source** tells SlideFiller where the picture of each row is. It appears after you [choose a picture shape](picture-shape.md).

## How to use it {#how-to-use}

1. Click the name of the column that holds the picture below the **Picture column** box, such as **+ Photo**.
2. If some rows have no picture, click **Choose** next to **Alternative picture** and choose a picture on your computer, such as a gray silhouette.

Either one is enough. If you choose an alternative picture and no column, every slide uses that picture.

## Parts {#parts}

| Part | What it does |
|---|---|
| **Picture column** | Choose the columns that have a link or path to a picture. See [Column box](../column-box.md) |
| **Alternative picture** | The picture used for rows that give no picture. Type the full path or click **Choose** |
| Trash button next to the alternative picture | Remove the alternative picture |
| **Clear all** | Remove the columns and the alternative picture of this shape. The crop methods are kept |

## Picture columns {#columns}

One column is usually enough. If you assign several, SlideFiller tries them in number order and uses the first picture it can get.

For example, you assign *New photo* and then *Old photo*. For each person, SlideFiller takes *New photo*. If that cell is blank, the link is broken, or the link isn't a picture, SlideFiller takes *Old photo*.

A cell must hold a link or a path, not a picture inserted in the cell. See [Picture cells](../../../prepare/data-file.md#picture-cells).

### Suggested columns {#suggestions}

Columns that seem to hold pictures come first, so you don't have to look for them:

1. A column with the same name as the picture shape.
2. A column whose name has one of these words: *photo, picture, image, img, pic, avatar, portrait, headshot, logo, icon, thumbnail, signature, link, url*, or Vietnamese words such as *ảnh, hình, chân dung, chữ ký, biểu tượng, liên kết, đường dẫn*.
3. The other columns.

The word must stand on its own and have all its accents: *Staff photo* counts, but *Photographer* and *anh the* don't. This is only the order of suggestions. You can choose any column.

## Alternative picture {#fallback}

The alternative picture is used when no column gives a picture: the cell is blank, the link is broken, the picture is too large, or no crop method works. This picture is also cropped with the [crop methods](crops/index.md) of the shape.

| When a row has no usable picture | On the slide |
|---|---|
| You chose an alternative picture | The alternative picture |
| You didn't choose one | The picture already on the template, uncropped |

In both cases, the log of the row has a [warning](../../../../troubleshooting.md#picture-missing), even when the cell was blank. That way you know who is still missing a picture.

The alternative picture is always a file on your computer, and you don't need to turn on **Allow pictures from this computer**.

## Supported picture types {#formats}

JPEG, PNG, WebP, TIFF, AVIF, BMP, and HEIC (photos taken with an iPhone). SlideFiller looks at the content of the file, not the extension, so a file with the wrong extension still works.

The **Alternative picture** box is stricter. It goes by the extension and accepts `.png`, `.jpg`, `.jpeg`, `.bmp`, `.webp`, `.tif`, `.tiff`, `.heic`, and `.heif`.

Animated pictures (GIF, animated WebP) can't be used. Save them as PNG or JPEG.

A downloaded picture can't be larger than 50 MB. You can change this number in [Settings](../../../../settings.md#downloads).

## Download pictures from the internet {#downloads}

- **A link used many times is downloaded only once** in each run.
- **A failed link is tried again** a few times before it's skipped. The number of tries is in [Settings](../../../../settings.md#retries). A link that answers 404 (not found) or 403 (not allowed) isn't tried again, because another try gives the same answer.
- **If the network drops**, SlideFiller saves the slides it has made, waits, and continues on its own when the network is back. You don't need to do anything.

## Messages in this part {#messages}

| Message | What to do |
|---|---|
| No chosen worksheet has the assigned columns | Check the column name, or choose the right worksheet in [step 2](../data.md) |
| The alternative picture for … was not found | The file was moved, renamed, or deleted. Click **Choose** and choose it again |
| This column has already been added | The column you typed is already in the box |
