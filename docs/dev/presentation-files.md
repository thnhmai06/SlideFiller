# Presentation files and workbooks

Presentations are read from `.pptx` and `.potx` and written as `.pptx` or `.ppsx`. Files with macros are not accepted.
A presentation (`OpenXmlPresentationService`) is read whole into memory and its file closed.

**A run does not keep the template.** Whole Open XML trees take many times the memory of their text, and a slide can have
over a thousand shapes of which a row changes a few. `SampleTemplateAsync` therefore makes a `TemplateSample` once and
lets the pptx go:

- The package is the template cut down to the slides the run copies, with their masters, layouts, media, charts, SmartArt
  and notes. `CreatePresentation` makes the empty frame of a worksheet from it, by removing the slides.
- `SlideSplit` splits each sampled slide at the top-level elements of its shape tree. One that holds `{{` or a picture
  stays in the slide part; the rest of the XML, written through `XmlReader` and `XmlWriter`, is kept as bytes. Links to
  other slides and comments are removed before. A slide without a shape tree is left whole and copied as a tree.
- Each worksheet opens a document of its own over the bytes (`OpenSlide`). A copy clones only the filled shapes. Its
  `Shapes` and `TextBoxes` show only those, which are all that anything fills.
- The copy is written whole, the filled shapes between the kept bytes, before the next slide is added and before a save
  (`OpenXmlPresentation.Complete`), straight into the part. Nothing builds its full tree.
- A relationship that the kept bytes name is never deleted, although the filled shapes no longer use it
  (`SlideSplit.Relationships`).

`SlideCopier` relies on the output having started as a copy of the template:

- Relationship ids are kept, so the XML of the slide is copied as it is.
- The copy uses the output's own layout and notes master, found by URI.
- Template pictures and media are stored once and shared by all copies. `Shape.LinkImage` therefore gives a shape another
  part and never writes into the shared one.
- A template picture is also held by the slide master while the presentation is open, so that replacing it on a new slide
  does not destroy it and write it again for the next one.
- Charts, diagrams, embedded objects and notes are copied for each slide. Comments, classic and modern, are left out
  without a word, together with the list of their authors.
- Links to other slides are left out and count as one warning per file.

**A run can have 50,000 slides**, so nothing done per slide may walk all slides or all parts. The open document holds
one slide at a time: `IPresentationFile.Keep` takes each finished slide out of it (`SlideHarvest`), compresses the slide
and the parts beside it, and appends them to the spool, `slides.tmp` in the working folder. Layouts, masters and the notes
master keep their names. The other parts of a slide get its number, and media are named after their SHA-256, so equal ones
are one entry. `Part.GetParentParts()` walks the whole package.

**The document never lets a deleted part go**: it keeps the part, its stream and its tree until it is disposed. So the XML
of a finished slide is never written into its part. It is compressed straight into the spool, and the trees are unloaded
before the slide is deleted. Written into the parts, 80 slides of 2.4 MB held 190 MB. The spool also reuses one buffer for
reading, because new arrays of that size wait for a full collection.

**Each record of the spool** has a length and a CRC, filled in after the record is written, so reading stops at the first one that is cut off or damaged. The
first record says what the slides were made from (template version, recipe and row selection) and which file they follow
(its slide count and the CRC of `presentation.xml`). `TakeOver` drops a spool that does not match. It also stops before a
slide whose picture is gone or changed. An append is flushed to the operating system only: a crash of the process keeps
it, a power cut may not.

**Pictures are not copied into the spool.** `Shape.LinkImage` gives a shape an image part that holds only the marker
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

While the record is there the save is not done, and undoing it puts the old end back or deletes the file. This happens at
once when a save fails, at the start of the daemon, and before a resume, a stop or a delete. While the save folder is missing
the record waits, because a drive can come back: the working folder then stays, also when the run is stopped, and the next start
of the daemon tries again. A presentation that is whole, every entry with its CRC, is never cut: the save was done, or another
file has taken its place.

`ZipDirectory` writes the zip itself, with Zip64 where it is needed, because `ZipArchive` holds in memory what it adds.
A picture on slides saved before and after the file was opened again is stored once, under its hash.

A `TextBox` is any element that holds paragraphs, so `OpenXmlTextBox.In` finds shapes, table cells and both forms of an
`mc:AlternateContent` alike. `OpenXmlSlide.WrittenParts` adds the parts beside the slide: charts (titles, labels and the
boxes drawn on them) and SmartArt, whose text is stored twice, as data and as the drawing PowerPoint shows.

`ShapeFrame` computes `Bounds`, which decides how an image is cropped. It applies the transform of every parent group
and takes a missing frame from the layout, then the master. `tests/fixtures/golden/*-shapes.json` pins the result.

Workbooks are read-only (`ExcelWorkbookService`, ExcelDataReader): `.xls`, `.xlsx`, `.xltx`, `.xlsb`, `.csv` and `.tsv`.
The sheets are read into memory on open and the file is closed. `CellText` gives a cell the text Excel shows by applying
the number format stored in the cell, in the culture of the machine; add no formatting of our own. The separator of a CSV
file is found among comma, semicolon, tab and `|`, unless the request names one.

A file that is only read lives in one place, `SourceFiles`, with one entry for each file. Opening it is a use: the first
loads the file, all uses at the same time share it, and the last one to be disposed releases it. No timer keeps a file for
someone who may come later. A file with another time or size on the disk is loaded beside the old one, which stays until its
own last use ends. A workbook never changes after it was read, so all uses get the same sheets. Of a presentation
(`TemplateFile`) the bytes are shared and each user gets a document of its own over them: the SDK parses a part when it is
first read, which two jobs cannot do at once on one document.

`SummarizeWorkbookAsync` and `SummarizePresentationAsync` open a file, let the model describe itself and close it again.
Previews are apart: `SfSlideRenderer`, the only code that uses Syncfusion, renders the requested slides into
`Previews` and opens the file only when a PNG is missing. The app asks for one slide a request, two at a time. The requests
share the drawing of the `TemplateFile`, which draws one slide after another, so the next request comes before the last use
has ended and the file is opened once. All drawing of a file is done on one thread (`WorkThread`): on any other, a
presentation of Syncfusion fails with a `NullReferenceException`. The fallback fonts of Syncfusion are used only when a font of
the file lacks a character it uses (`FontCoverage`): with any of them each text is looked up in all fonts of the machine,
which took longer than drawing the slide. Each slide gets a path or a problem.
`Setting.Preview.FallbackFont` replaces fonts the machine lacks; it is part of the cache key and never changes the
presentation. `Previews` is cleared at every start.
