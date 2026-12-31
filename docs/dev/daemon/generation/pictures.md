---
title: Pictures
---

How the picture of a shape is found and got ready. How it is cut is in [Images](/daemon/images), and how it is downloaded in
[Downloads and the network](/daemon/generation/network).

## Which picture wins

`PicturePicker` decides. The columns are tried in turn and the first that gives a *usable* picture wins, then the
fallback, then the template keeps its own. Example: column "Ảnh" has a dead link and "Ảnh cũ" a good one, so the slide
gets "Ảnh cũ" and no warning. When no column works, blank ones included, that is one warning per picture (`ItemMissing`),
also when the fallback took its place. A picture never fails a slide. Only a folder of the app that cannot be written
stops the worksheet (`Daemon.DiskFull`, `Daemon.NotWritable`).

## Pictures ahead

`PictureQueue` works ahead. While a slide is made, the pictures of the next 3 rows are downloaded and those of
the next row are cropped, at most 8 at once in a worksheet. A cropped picture is written to the working folder at once,
under a temporary name that no save deletes, and takes the name of its hash when its slide is made. The slides take them
in order. All worksheets together work on half as many pictures at a
time as the processor has cores, so the user can go on working. Cutting and encoding is most of the time of a run
with pictures.

## Rows ahead

`RowsAhead` tells of the rows whose turn has not come. A row whose pictures are downloaded or cropped before its turn is told
as `Processing` with that stage, and as `Waiting` once all of it is done; in its turn it is `Processing` again. A picture
that was already there is no work. Work cut off by a pause, a stop or a failure is not told as done: clients forget the rows
of a worksheet that stops running, and `RunBoard` keeps the rows at work for `run.list` until then.

## What a cell may mean

What a cell may mean is decided by `ImageSourcePolicy` alone: a full local path (only with `allowLocalPaths`), an
`http`/`https` URL with a dotted DNS or IP host (a value without `://` gets `https://` first), or nothing usable. The
fallback picture belongs to the author of the request and is exempt.
