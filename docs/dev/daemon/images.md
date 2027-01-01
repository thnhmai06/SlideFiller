---
title: Images
---

`SlideFiller.Infrastructure.Images` uses **NetVips** (the Domain's abstract `Image`, implemented by `VipsImage`), loaded via
`IImageLoader.Open(path)`. The crop pipeline is fully in-memory and the result goes straight into
the working folder of the worksheet (`Shape.LinkImage` names the file).

## A picture keeps its own resolution

A picture is cut to the proportions of the shape frame, never made smaller and never
enlarged. The target size of `ICropper` says the proportions; `InterestOption` also chooses its region on a copy that
just covers that size.

## Opening

- `Open` gives an upright 8-bit image in sRGB, or grey: other profiles, CMYK and 16 bit are converted. A file cut off in
  the middle is an error, at the latest when its pixels are read.
- GIF files, WebP files that move and HEIC sequences are refused, by what the file holds and not by its name:
  `Picture.NotAPicture`.

## Formats

libvips reads all but two formats. Its build has no decoder for them, so `PictureHeader` recognises them by the
first bytes of the file, another library decodes them to pixels, and from there they are NetVips images like any other.
`Source` is `null`: the file itself never goes into a slide.

| Format | System | Read by |
|---|---|---|
| BMP | all | OpenCV, which the face detector brings anyway |
| HEIC | Windows, Linux | Magick.NET (Q8). A policy forbids everything but reading HEIC |
| HEIC | macOS | ImageIO and CoreGraphics of the system. Magick.NET has no build for Intel Macs, so its native library is left out of both Mac packages |

An AVIF is a HEIF file too, and stays with libvips. A file that only says `mif1` is a HEIC when libvips reports HEVC
inside. A HEIC comes out upright, in 8 bits, with its colours converted to sRGB; only its first picture is read.

## Limits

A BMP or HEIC whose header says more than 16384 pixels on a side, or more than 128 megapixels, is refused
before anything is decoded. So is a HEIC whose file ends inside its `meta` or `mdat` box.

## HEVC patents

HEIC pictures are compressed with HEVC, which patents cover. The Windows and Linux packages ship a
decoder (in Magick.NET); macOS uses the one of the system.

## A crop is looked for on a small copy

`Image.ToPixels(size)` scales while libvips reads, so the detector and the
interest crop never hold the picture at its own size. Doing so took 17 MB for each copy of a 6 MP photo, and a quarter
more memory at the peak of a run. The region found is then cut from the original.

## Faces are looked for once

`AnchorCropper` keeps the faces for as long as the picture is open, because
the crops of a list are tried one after the other. The default list asks for the eyes and then for the face, so a photo
without a face would be searched twice otherwise.

OpenCV opens the model by a UTF-8 path, which Windows reads in the code page of the system unless the program says
otherwise. `app.manifest` of the daemon says so. Without it, no face is found when the folder of the app has letters with
accents in its path.

## One thread for each picture

Each picture gets one thread, in libvips and in OpenCV. The app already works on several pictures at once
(`PicturePicker`), and by default each library took a thread for every core on top. Without that, 600 slides with a face crop
take a sixth less processor time and 70 MB less memory, and are no slower. One picture alone takes as long as before.

## The PNG level

The PNG level is 3 with the filter `Up`. Against the defaults of libvips photos take half the time and give files a
third smaller; flat graphics differ little.

## What goes into the slide

What goes into the slide (`PicturePicker`) is the file itself with a crop (`srcRect`) when any program can show it: a PNG or
a baseline or progressive JPEG with 8 bits, upright, in sRGB or grey. `Image.Source` is `null` for a picture that was turned
or converted, and `OriginalPicture` copies the file without metadata, further frames and what follows the picture. The part
cut off therefore stays in the presentation. Any other picture becomes a PNG of the crop without metadata (`Image.Encode`).
So nothing is compressed with loss a second time. Compressing the PNG was most of the work: 600 slides with a photo of 1600 ×
1600 took 19 s and 1.1 GB, and take 11 s and 0.26 GB. When less than one pixel would be cut off, the whole picture is taken
and no crop is looked for, so a face crop of such a picture succeeds without a face.

## Failures

A file that does not open is `Picture.NotAPicture`; one whose pixels cannot be read, or on which no crop finds anything to
go by, `Picture.CropFailed`. A crop that throws on a readable picture is `Picture.ProcessingFailed`, and the next option has
its turn. The message of the library goes to the run log on `Debug`, without the path.

## Interfaces

- `ICropper.CropAsync(Image, Size targetSize, params RoiOption[] options)` → `Image?` — tries each `RoiOption` in
  order (`AnchorOption` via `IAnchorCropper`, `InterestOption` via `IInterestCropper`) and returns the first that
  succeeds; `null` if none do or `targetSize` is invalid.
- Image data travels as `Stream` (`ReadOnlyShape.OpenImage()`, `Shape.LinkImage(name)`).
- Face detection: `IFaceDetector.DetectAsync` (OpenCV YuNet; returns `DetectedFace` = `Face` + score), pooled via
  `YuNetPool` (generic `Pool<T>`, bounded by
  `Environment.ProcessorCount` — CPU-bound native work; unrelated to `MaxConcurrentWorksheets`).
- Always `using` for `Image`.
