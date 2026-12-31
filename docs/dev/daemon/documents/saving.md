---
title: Saving a presentation
---

How finished slides wait, and how a save adds them to the file without reading or rewriting the slides already there.

```mermaid
flowchart LR
    S["Finished slide"] -- "compressed" --> P["slides.tmp<br>(the spool)"]
    I["Cropped pictures"] --> W["Working folder"]
    P --> V["Save"]
    W --> V
    V -- "1. old end of the file" --> U["save.undo"]
    V -- "2. appended" --> F["Presentation"]
```

## The spool

A run can have 50,000 slides, so nothing done per slide may walk all slides or all parts. The open document holds
one slide at a time: `IPresentationFile.Keep` takes each finished slide out of it (`SlideHarvest`), compresses the slide
and the parts beside it, and appends them to the spool, `slides.tmp` in the working folder. Layouts, masters and the notes
master keep their names. The other parts of a slide get its number, and media are named after their SHA-256, so equal ones
are one entry. `Part.GetParentParts()` walks the whole package.

### Why a finished slide is never written into its part

The document never lets a deleted part go: it keeps the part, its stream and its tree until it is disposed. So the XML
of a finished slide is never written into its part. It is compressed straight into the spool, and the trees are unloaded
before the slide is deleted. Written into the parts, 80 slides of 2.4 MB held 190 MB. The spool also reuses one buffer for
reading, because new arrays of that size wait for a full collection.

### Records

Each record of the spool has a length and a CRC, filled in after the record is written, so reading stops at the first one
that is cut off or damaged. The first record says what the slides were made from (template version, recipe and row selection)
and which file they follow (its slide count and the CRC of `presentation.xml`). `TakeOver` drops a spool that does not match.
It also stops before a slide whose picture is gone or changed. An append is flushed to the operating system only: a crash of
the process keeps it, a power cut may not.

## A save

Pictures are not copied into the spool. `Shape.LinkImage` gives a shape an image part that holds only the marker
`sf-picture:{hash}.png` (or `.jpg`), and the slide names the file. A save streams it from the working folder:

1. It reads nothing of the slides in the file. `PresentationManifest` holds what names them: `presentation.xml`, its
   relationships and `[Content_Types].xml`.
2. It writes everything behind the last kept entry, which is little, to `save.undo` and flushes it. For a first save the
   record says that there was no file.
3. It cuts the file there, appends the packed bytes of the spool without compressing them again, then the pictures
   uncompressed, `docProps`, the new manifests and the directory. The next save cuts off what it rewrites, so no unused
   bytes pile up.
4. It flushes, reads the new entries back (.NET checks their CRC), deletes the record, and only then the spool and the
   pictures.

## Undoing a save

While the record is there the save is not done, and undoing it puts the old end back or deletes the file. This happens at
once when a save fails, at the start of the daemon, and before a resume, a stop or a delete. While the save folder is missing
the record waits, because a drive can come back: the working folder then stays, also when the run is stopped, and the next
start of the daemon tries again. A presentation that is whole, every entry with its CRC, is never cut: the save was done, or
another file has taken its place.

## The zip file

`ZipDirectory` writes the zip itself, with Zip64 where it is needed, because `ZipArchive` holds in memory what it adds.
A picture on slides saved before and after the file was opened again is stored once, under its hash.
