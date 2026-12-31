---
title: Region
sidebar_position: 2
---

The **Region** type finds the part of a picture worth keeping without needing a face. Use it for product photos, landscapes, or as a backup at the end of the list.

![The settings of a region](/img/en/region.png)

## How to use it {#how-to-use}

1. Open a crop method whose name starts with **Region**, or add a new one.
2. Choose a **Region type**.
3. Look at the example picture: the bright part is what's kept with the proportions of the picture shape on the template.

## Parts {#parts}

| No. | Part | What it does |
|---|---|---|
| 1 | **Crop type** | Switch between [**Anchor point**](anchor.md) and **Region** |
| 2 | **Region type** | Choose how to find the part to keep |
| 3 | Example picture | Shows how that region type crops a sample picture |

## Region types {#types}

**Details** opens the code in the libvips image library that finds the part to keep, like the link of the same name in the app.

| Type | Description | Details |
|---|---|---|
| **Attention** | Looks for features likely to draw human attention. | [Details](https://github.com/libvips/libvips/blob/v8.18.8/libvips/conversion/smartcrop.c#L202-L318) |
| **Entropy** | Uses an entropy measure. | [Details](https://github.com/libvips/libvips/blob/v8.18.8/libvips/conversion/smartcrop.c#L104-L174) |
| **Low** | Positions the crop towards the low coordinate. | [Details](https://github.com/libvips/libvips/blob/v8.18.8/libvips/conversion/smartcrop.c#L358-L362) |
| **High** | Positions the crop towards the high coordinate. | [Details](https://github.com/libvips/libvips/blob/v8.18.8/libvips/conversion/smartcrop.c#L381-L384) |
| **All** | Everything is interesting. The picture is not cropped but stretched to fill the frame. | [Details](https://github.com/libvips/libvips/blob/v8.18.8/libvips/conversion/smartcrop.c#L386-L391) |

In plain words:

- **Attention** suits pictures with a standout subject, such as a person, bright colors, or high contrast.
- **Entropy** keeps the part with lots of detail and drops plain areas such as sky or walls.
- **Low** keeps the left side of a landscape picture, or the top of a portrait picture.
- **High** keeps the right side of a landscape picture, or the bottom of a portrait picture.
- **All** keeps the whole picture but distorts it if the proportions differ. Use it only for patterns, or when all pictures already have the right proportions.

## Which type to choose {#which}

| Picture | Try |
|---|---|
| Products, food, pets | **Attention** |
| Landscapes, buildings, pictures with no clear subject | **Entropy** |
| Documents, screenshots with an important top part | **Low** |

This type works with any picture that can be read, so crop methods after it in the list are never tried.
