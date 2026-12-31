---
title: Crop methods
sidebar_position: 3
---

A picture rarely has the same proportions as the shape on the slide. A portrait photo in a square shape must lose part of the top or bottom. **Crop methods** decide which part stays.

For example, a full-body photo goes into the round shape of a staff card. If you crop the center, the shape shows only the shirt. With a face-based crop, the shape shows the face.

This part appears when the picture shape has a column or an alternative picture.

## List of crop methods {#list}

Each picture shape has a list of crop methods. SlideFiller tries them from top to bottom and uses the first one that works. The default list has three:

| Order | Crop method | When it's used |
|---|---|---|
| 1 | **Anchor point · Face · Between the eyes** | The picture has a face. The eyes are about one third from the top of the shape |
| 2 | **Anchor point · Face · Whole face** | A face is found but the eyes can't be located |
| 3 | **Region · Entropy** | The picture has no face, such as a product photo. This method always works |

There are two kinds of crop:

- [**Anchor point**](anchor.md) follows a point, such as the point between the eyes, and puts it where you want in the shape.
- [**Region**](region.md) finds the part of the picture worth keeping on its own.

:::tip[Tip]

Always keep a **Region** method at the end of the list. If you have only face-based methods, any picture without a face is reported as *the picture cannot be cropped*.

:::

## Change the list {#changes}

<video src="/SlideFiller/docs/en/img/en/crop.mp4" controls muted loop playsinline preload="metadata" aria-label="Open a crop method, drag the point in the frame, and reorder two crop methods"></video>

| To | Do this |
|---|---|
| View or edit a crop method | Click its row to open it, click again to close it |
| Change the order | Drag the ⠿ handle at the start of the row, or click the row and press <kbd>Alt</kbd>+<kbd>↑</kbd> or <kbd>Alt</kbd>+<kbd>↓</kbd> |
| Add a crop method | Click **+ Add a method** and choose **Anchor point** or **Region**. The new method goes to the end |
| Remove a crop method | Click × at the end of the row. You can't remove the last one |
| Go back to the default list | Click **Reset** |

## How SlideFiller crops {#how-it-works}

SlideFiller always keeps the largest possible part of the picture with the proportions of the shape. A crop method only decides where that part is. It doesn't enlarge the picture.

For example, a 600 × 900 portrait photo goes into a square shape. The part kept is a 600 × 600 square. The full width is used, so the crop method can only move the square up or down.

That means:

- A small face in a wide photo stays small on the slide. If you want a larger face, crop the photo first.
- A picture that already has the proportions of the shape isn't cropped at all, whichever method you choose.
