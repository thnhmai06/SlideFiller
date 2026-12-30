---
title: Replace Pictures
---

In step 4, **Replace Pictures**, you replace pictures of the template with those your workbook names. What a cell can hold is described in [Picture cells](prepare-workbook.md#picture-cells).

![Step 4 with the column Photo chosen](/img/en/step-4.png)

The step needs a template. The line of the closed step shows how many pictures are set up.

## Picture on the slide

Click a picture on the slide, or its name in the list **Picture shapes** beside it. Click it again to let it go. Where pictures overlap, click again to reach the one below.

A picture that is set up has a mark. One with a warning has a `!` before its name. Pictures you do not set up stay as they are in the template.

## Picture source

A picture can be a JPEG, PNG, WebP, TIFF, AVIF, BMP or HEIC file, such as a photo from an iPhone. What the file holds counts, not its name. GIF files and moving WebP or HEIC pictures are not accepted. A BMP or HEIC picture goes into the presentation as a PNG.

| Part | What it does |
|---|---|
| **Picture column** | The columns with the links or paths. The first one with a usable picture wins. The box works like [the one for text](placeholders.md#columns-of-a-placeholder) |
| **Alternative picture** | A picture on your computer for rows where no column gives a usable one, for example a grey silhouette. Type its path or click **Choose picture** |
| **Remove picture** | Takes the alternative picture away |
| **Clear all** | Removes the columns and the alternative picture of this shape |

Under the box, the app suggests columns. A column named like the picture on the slide comes first. Next are the columns whose name has one of these words, in English or Vietnamese:

- photo, picture, image, img, pic, avatar, portrait, headshot, logo, icon, thumbnail, signature, link, url
- ảnh, hình, chân dung, chữ ký, biểu tượng, liên kết, đường dẫn

The word has to stand on its own and keep its accents: `Staff photo` and `photo_2` count, `Photographer` and `anh the` do not. This only changes the order. You can pick any column.

Without an alternative picture, those rows keep the picture of the template, uncropped. The row gets a [warning](errors.md#picture-missing) either way, also when its cells are blank.

## Crop methods {#crops}

A photo rarely has the proportions of its place on the slide, so part of it has to go. **Crop methods** decide which part stays. They appear once the picture has a column or an alternative picture. SlideFiller tries them from top to bottom and uses the first that works.

The default list suits portraits and other photos alike:

1. **Anchor point · Face · Between the eyes** puts the point between the eyes in the upper third.
2. **Anchor point · Face · Whole face** puts the face a little above the middle, if the eyes are not found.
3. **Region · Entropy** uses an entropy measure, if there is no face. This always works.

| Part | What it does |
|---|---|
| Line of a crop method | Click to open or close its settings |
| Handle ⠿ | Drag to change the order, or press <kbd>Alt</kbd>+<kbd>↑</kbd>, <kbd>↓</kbd> |
| × | Removes the crop method. The last one cannot be removed |
| **+ Add a method** | Adds an **Anchor point** or a **Region** at the end |
| **Reset** | Brings the default list back |

### Anchor point

This method takes a point of the picture and puts it at a fixed place in the frame.

![The settings of an anchor point](/img/en/crop.png)

| Setting | Meaning |
|---|---|
| **Crop type** | Changes the method to a **Region** and back |
| **Anchor to** | **Face**, or **Picture ratio** for a point of the picture itself |
| **Part** | For a face: the whole face, an eye, between the eyes, the nose, the mouth or one of its corners. Left and right are those of the person. You can also click a dot on the drawn face |
| **Anchor** x, y | Shifts the point from there. 0 and 0 mean no shift. 0.5 is half the size of the face or picture; for the eyes it is half the distance between them, and for the mouth half its width |
| **Pivot** x, y | Where the point ends up in the frame, from 0 (left or top) to 1 (right or bottom). 0.5 and 0.5 are the middle |
| Arrow beside x and y | Puts the numbers back |

The frame on the right has the proportions of your picture shape. Drag the blue point in it to set the pivot, or move it with the arrow keys. It snaps to the thirds and the middle. The percentages show how the frame is divided. With **Picture ratio**, a second frame sets the anchor in the same way.

Turning the mouse wheel over a number changes it in steps of 0.05.

A method that needs a face is skipped when no face is found.

### Region

This method looks for the part worth keeping. The example picture shows what each **Region type** does with the proportions of your shape. **Details** opens the code that chooses the part, in the image library libvips, like the link of the same name in the app.

The low coordinate is the left or the top of the picture, the high one the right or the bottom.

| Type | Description | Details |
|---|---|---|
| **Attention** | Looks for features likely to draw human attention. | [Details](https://github.com/libvips/libvips/blob/v8.18.8/libvips/conversion/smartcrop.c#L202-L318) |
| **Entropy** | Uses an entropy measure. | [Details](https://github.com/libvips/libvips/blob/v8.18.8/libvips/conversion/smartcrop.c#L104-L174) |
| **Low** | Positions the crop towards the low coordinate. | [Details](https://github.com/libvips/libvips/blob/v8.18.8/libvips/conversion/smartcrop.c#L358-L362) |
| **High** | Positions the crop towards the high coordinate. | [Details](https://github.com/libvips/libvips/blob/v8.18.8/libvips/conversion/smartcrop.c#L381-L384) |
| **All** | Everything is interesting. The picture is not cropped but stretched to fill the frame. | [Details](https://github.com/libvips/libvips/blob/v8.18.8/libvips/conversion/smartcrop.c#L386-L391) |

## Notices about a picture

| Notice | What to do |
|---|---|
| No chosen worksheet has the assigned columns | Check the names, or choose the right worksheet in step 2 |
| The alternative picture for … was not found | The file was moved or deleted. Choose it again |
| The template slide no longer has the shape … | It was renamed or removed in PowerPoint. Pick the new one in **Move to another shape…**, or click **Remove rule** |

## Quality

Pictures are only cut, never made smaller, and stored without loss. Presentations with many large photos can become large files. The camera, time and place stored in a photo are not copied.

Most JPEG and PNG pictures are cropped the way PowerPoint does it: the part cut off is hidden but still in the file. Click **Crop** in PowerPoint to see it or to move the picture. If nobody should see that part, choose **Compress Pictures** in PowerPoint and tick **Delete cropped areas of pictures** before you share the file.

You can limit the size of pictures and the speed of downloads in the [settings](settings.md#network).

## Network loss

SlideFiller saves the slides made so far, waits, and goes on by itself once the network is back. A picture is only given up when the network works and its link does not.
