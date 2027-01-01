---
title: Templates and slides
---

How the slides of a run come from one slide of the template.

## A run does not keep the template

Whole Open XML trees take many times the memory of their text, and a slide can have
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

## Copying a slide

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

## Where text can be

A `TextBox` is any element that holds paragraphs, so `OpenXmlTextBox.In` finds shapes, table cells and both forms of an
`mc:AlternateContent` alike. `OpenXmlSlide.WrittenParts` adds the parts beside the slide: charts (titles, labels and the
boxes drawn on them) and SmartArt, whose text is stored twice, as data and as the drawing PowerPoint shows.

## The frame of a shape

`ShapeFrame` computes `Bounds`, which decides how an image is cropped. It applies the transform of every parent group
and takes a missing frame from the layout, then the master. `tests/fixtures/golden/*-shapes.json` pins the result.
