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
  does not destroy it and write it again for the next one. A save lets it go.
- Charts, diagrams, embedded objects and notes are copied for each slide. Comments, classic and modern, are left out
  without a word, together with the list of their authors.
- Links to other slides are left out and count as one warning per file.

**A run can have 50,000 slides**, so nothing done per slide may walk all slides or all parts. `AddSlide` returns the new
slide (never look it up by index), remembers the count and the next id, and writes the slide before it into the package and
lets its XML tree go. The trees took ten times the memory of the file. The text of the slides added since the last save is not compressed, so
every 250 slides, later every quarter more, `Pack` saves into memory. `Part.GetParentParts()` walks the whole package.

**Saved pictures are never in memory.** `Shape.LinkImage` gives a shape an image part that holds only the marker
`sf-picture:{hash}.png` (or `.jpg`), one part for each picture of a session, also when shapes show different parts of it. `PresentationStore` puts the pictures in when it saves:

1. It compares the entries of the presentation in memory with the zip directory of the file. An entry with the same name,
   length and CRC stays where it is. A marker is compared by the picture it names, because a part name is used again
   once its slide is gone.
2. It writes everything behind the last kept entry, which is little, to `save.undo` and flushes it. For a first save the
   record says that there was no file.
3. It cuts the file there and appends the new entries, the pictures uncompressed and streamed from disk. The parts that
   every save changes (`IsAlwaysNew`) go last, then the directory. So the next save cuts them off, and no unused bytes pile up.
4. It flushes, reads the new entries back (.NET checks their CRC), deletes the record and only then those pictures.

While the record is there the save is not done, and undoing it puts the old end back or deletes the file. This happens at
once when a save fails, at the start of the daemon, and before a resume, a stop or a delete. While the save folder is missing
the record waits, because a drive can come back: the working folder then stays, also when the run is stopped, and the next start
of the daemon tries again. A presentation that is whole, every entry with its CRC, is never cut: the save was done, or another
file has taken its place.

`ZipDirectory` writes the zip itself, with Zip64 where it is needed, because `ZipArchive` holds in memory what it adds.
Opening the file again replaces each uncompressed picture by a marker that says it is already there. A picture on slides
made before and after that is stored twice. When another program saved the file and compressed its pictures, they are loaded whole.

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
