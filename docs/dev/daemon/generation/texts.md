---
title: Texts
---

`TextComposer` fills the placeholders of a slide from the cells of its row.

## Which column wins

For each `TextInstruction` the first column with a non-blank cell wins. A cell with an error of Excel counts as
blank (`Worksheet.GetRowErrors`, by the type of the cell, so a typed `#N/A` is a text). When none has a text the place
stays empty, which is one warning per placeholder (`ItemMissing`).

A placeholder no column is bound to stays as it is written, also inside a block, and a block of such a name keeps both
tags and shows its content. The worksheet warns of the name once (`ItemUnbound`). The engine takes a name without a value
for unbound, and `TextComposer` leaves such a tag in the static text around it, so it never reaches the engine and keeps
the format of each run.

## Conditional blocks

A name that the template uses in conditional blocks only (`ITemplateEngine.ScanShown`) is there to be blank. When no column has
a text for it, that is `ItemConditional` and no warning, unless a cell holds an
error or the slide has a gap: `{{^Phone}}Mail: {{Mail}}{{/Phone}}` with both blank (`ITemplateEngine.ScanMissed`, asked for
the row, as only its values say which blocks are shown).

## The template engine

`MustacheEngine` reads a small part of Mustache with code of its own. Preparing the data is the user's work, so every value is
text: commas, JSON, `0` and `false` have no meaning, and the text of the cell goes into the slide unchanged.

| Tag | Result |
|---|---|
| `{{{Name}}}`, `{{Name}}`, `{{&Name}}` | The value |
| `{{#Name}}…{{/Name}}` | The block, once, when the value is not blank |
| `{{^Name}}…{{/Name}}` | The block when the value is blank |
| `{{{.}}}` | The value of the innermost block. Only for templates of earlier versions: the user guide teaches the name |
| `{{!note}}` | Nothing |
| `{{>Name}}`, `{{=…}}` | Not supported: the tag stays as it is written |
| A placeholder or block tag with a line break or a paragraph break in it | Plain text, not a tag. A comment may have them and is still nothing |

Names ignore case, also between a block and its end. A dot is part of the name, and so is a sign inside three braces, except
`!`, which starts a comment: `{{{S.T.T}}}` and `{{{#STT}}}` are the columns *S.T.T* and *#STT*. When a block and its end do not
match, the whole text box stays as it is written.

## Format

A value has one format, that of the first letter of the placeholder's name; the text around it keeps its own.
