---
title: Anchor point
sidebar_position: 1
---

The **Anchor point** type takes a point on the picture, such as the point between the eyes, and puts it at a spot you choose in the shape. Use it for portraits, so that every face is in the same place on the slides.

![The settings of an anchor point](/img/en/crop.png)

## How to use it {#how-to-use}

1. Open a crop method whose name starts with **Anchor point**, or add a new one.
2. Under **Anchor to**, choose **Face** or **Picture ratio**.
3. If you anchor to the face, click a dot on the drawn face to choose a part.
4. In the frame on the right, drag the blue point to where you want that part to be.

## Parts {#parts}

| No. | Part | What it does |
|---|---|---|
| 1 | **Crop type** | Switch between **Anchor point** and [**Region**](region.md) |
| 2 | **Anchor to** | **Face**, or **Picture ratio** to take a point of the picture itself |
| 3 | **Part** | Choose a part of the face. Appears only when you anchor to the face |
| 4 | **Anchor** | [Move the anchor point](#anchor) away from the chosen part |
| 5 | **Pivot** | [Where the anchor point goes](#pivot) in the shape |
| 6 | Drawn face | Click a dot to choose a part |
| 7 | Preview frame | Has the proportions of the picture shape on the template. Drag the blue point to set the pivot |

The curved arrows next to **Anchor** and **Pivot** set the numbers back to their defaults.

## Anchor to the face {#face}

The parts you can choose are: the whole face, left eye, between the eyes, right eye, nose, mouth, left mouth corner, and right mouth corner. Left and right are from the point of view of the person in the picture, so the left eye is on the right side of the picture.

Click the top of the head of the drawn face to choose **Whole face**.

- **If no face is found**, this crop method is skipped and SlideFiller tries the next one. A face that is too small, turned far to the side, or covered may not be detected.
- **If there are several faces**, SlideFiller takes the middle point of all of them and doesn't pick one person. In a wide group photo, the people at the sides may be cut off.

## Anchor to the picture ratio {#image}

Takes a point of the picture without needing a face. At first it's the center of the picture. Use it when all pictures have the same layout, such as product photos taken the same way.

When you choose **Picture ratio**, the drawn face is replaced with a second picture frame. Drag the point in that frame to set the anchor.

## Anchor {#anchor}

The anchor is the point on the picture used as the reference when cropping. **x** is horizontal, **y** is vertical. Positive numbers move right and down, negative numbers move left and up. 0 means no move.

How far 1 moves depends on the part:

| Anchor to | 1 equals |
|---|---|
| Whole face, nose | The size of the face |
| Left eye, between the eyes, right eye | The distance between the eyes |
| Mouth, mouth corners | The width of the mouth |
| Picture ratio | The size of the picture. −0.5 is the left or top edge, 0.5 is the right or bottom edge |

For example, if you anchor to **Whole face** with y = −0.5, the reference point is the top of the face, around the forehead.

## Pivot {#pivot}

The pivot is where the reference point sits in the shape after the crop. 0 is the left or top edge, 1 is the right or bottom edge, and 0.5 is the center.

| Pivot x, y | The reference point sits |
|---|---|
| 0.5 and 0.5 | In the center of the shape |
| 0.5 and 0.33 | In the middle horizontally, one third from the top |
| 0 and 0 | In the top-left corner |

There are three ways to set it:

- Drag the blue point in the preview frame. The point snaps to the third lines and the center.
- Click the frame and use the arrow keys, 0.01 at a time.
- Type a number in the box, or scroll the mouse wheel over the box to change it by 0.05.

The percentages around the frame show how wide the parts are that the point divides the frame into.

:::note[The reference point isn't always exactly at the pivot]

The crop never goes outside the picture. If a face is close to the edge of the picture, SlideFiller puts it as near the pivot as it can. In a direction where the picture is already fully used, the pivot has no effect. See [How SlideFiller crops](index.md#how-it-works).

:::

## Examples {#examples}

| To | Settings |
|---|---|
| Staff card, eyes one third from the top | Face, **Between the eyes**, Pivot 0.5 and 0.33 |
| Face in the center of a round shape | Face, **Whole face**, Pivot 0.5 and 0.5 |
| Always keep the top of the picture | **Picture ratio**, Anchor y = −0.5, Pivot y = 0 |
