---
title: Texts
---

`TextComposer` fills the placeholders of a slide from the cells of its row.

## Which column wins

For each `TextInstruction` the first column with a non-blank cell wins. A cell with an error of Excel counts as
blank (`Worksheet.GetRowErrors`, by the type of the cell, so a typed `#N/A` is a text). When none has a text the place
stays empty, which is one warning per placeholder (`ItemMissing`).

A placeholder no column is bound to has no value, so Mustache renders it as empty text, and the worksheet warns of it once
(`ItemUnbound`).

## Conditional blocks

A name that the template uses in conditional blocks only (`ITemplateEngine.ScanShown`) is there to be blank. When no column has
a text for it, that is `ItemConditional` and no warning, unless a cell holds an
error or the slide has a gap: `{{^Phone}}Mail: {{Mail}}{{/Phone}}` with both blank (`ITemplateEngine.ScanMissed`, asked for
the row, as only its values say which blocks are shown). A name without a column leaves the same gap inside a block, and
nothing tells it, because it may be a field of the items of a list.

## Format

A value has one format, that of the first letter of the placeholder's name; the text around it keeps its own.
