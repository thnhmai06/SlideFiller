---
title: 4. Replace Pictures
sidebar_position: 4
---

In step 4, **Replace Pictures**, you tell SlideFiller which pictures on the template slide to replace, and which column the new picture comes from. When the run works, each row of data makes a slide with that row's picture.

For example, a staff card slide has a round picture, and the workbook has a column *Photo* with a link to each person's photo. You assign the column *Photo* to the round picture, and each person gets a card with their own photo.

![Step 4 with a chosen picture shape, the picture source, and the crop methods](/img/en/step-4.png)

## How to use it {#how-to-use}

1. Click the picture on the slide that you want to replace. Its settings appear below.
2. Under **Picture column**, click the column that has the link or path of the picture, such as **+ Photo**.
3. If you like, choose an **Alternative picture** for rows that have no picture.
4. Check **Crop methods**. The default settings suit most portraits, so you usually don't need to change anything.
5. Repeat for the other pictures, if the slide has more than one.

Pictures you don't set up stay as they are on the template.

## Parts of this step {#parts}

| No. | Part | What it does |
|---|---|---|
| 1 | Picture of the template slide | Click to [choose a picture shape](picture-shape.md) |
| 2 | **Picture shapes** | A list of the picture shapes on the slide. You can click these too |
| 3 | **Picture source** | Sets [where the picture comes from](source.md): which column, and which picture to use when there's none |
| 4 | **Crop methods** | Sets [which part of the picture to keep](crops/index.md) when the picture doesn't fit the shape |
|   | **Typing tips** | Open a summary of how to use the [column box](../column-box.md) |

When this step is closed, its title row shows how many picture shapes are set up, such as *01 picture shape*.

## Special cases {#special-cases}

- **No template yet.** The step shows *Choose a template in step 1 to choose picture shapes*. Go back to [step 1](../template/index.md) to choose a template file and slide.
- **The slide has no picture shapes.** The step shows *This slide has no picture shapes*. Open the template file in PowerPoint, insert a picture where you want one, and save. See [Template file](../../../prepare/template.md#pictures).
- **You edited the template file and a picture shape is gone.** Its settings are kept so you can move them to another shape. See [Lost rules](../lost-rules.md).

## Picture quality {#quality}

SlideFiller only crops pictures. It doesn't shrink them or lower their quality. So a presentation with many large pictures can be very big.

Camera details, and the time and place a photo was taken, aren't copied to the slide.

:::caution[Cropped parts may still be in the file]

For most JPEG and PNG pictures, SlideFiller crops the way PowerPoint does: the cropped part is only hidden. In PowerPoint, click **Crop** to see it again, or move the picture as you like.

If you don't want the recipient to see the cropped parts, click a picture in PowerPoint, choose **Compress Pictures**, select **Delete cropped areas of pictures**, and then send the file.

:::

## Related problems {#related-problems}

- [A slide keeps the template picture, or uses the alternative picture](../../../../troubleshooting.md#picture-missing)
- [Can't be reached, or error 404](../../../../troubleshooting.md#picture-linkunreachable)
- [Not a picture](../../../../troubleshooting.md#picture-notapicture)
- [The picture can't be cropped](../../../../troubleshooting.md#picture-cropfailed)
