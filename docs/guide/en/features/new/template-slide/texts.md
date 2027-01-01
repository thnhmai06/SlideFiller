---
title: 3. Replace Text
sidebar_position: 3
---

In step 3, **Replace Text**, you say which column each [placeholder](../../prepare/template.md#text-placeholders) on the slide takes its text from. When the run works, the placeholder on each slide is replaced with the content of that row.

For example, the placeholder `{{{Name}}}` takes the column *Name*. The slide for the first row shows *Laura Bennett*, and the next slide shows *Marcus Reed*.

![Step 3 with the column of each placeholder](/img/en/step-3.png)

## How to use it {#how-to-use}

1. Find the placeholder name in the list.
2. Click the column to fill in below the box, such as **+ Name**. A column with the same name as the placeholder always comes first.
3. Do the same for the other placeholders.

SlideFiller doesn't assign columns for you, even when the names are identical.

## Parts {#parts}

| No. | Part | What it does |
|---|---|---|
| 1 | Placeholder name | The name between the braces on the template slide |
| 2 | [Column box](column-box.md) | Choose one or more columns |
| 3 | **Find a placeholder** | Shorten the list by name |
| 4 | **Typing tips** | Open a summary of how to use the column box |

A slide whose notes contain placeholders also has the check box [**Replace in notes too**](#notes).

When this step is closed, its title row shows how many placeholders have a column.

## How text is filled in {#how-text-is-filled}

- The text takes the font, size, and color of the first character of the placeholder name.
- Numbers and dates are filled in with the format of the cell in Excel. See [Text cells](../../prepare/data-file.md#text-cells).
- A cell with several lines also breaks into lines on the slide.
- Spaces at the start and end of a cell are removed.

**When a cell is blank**, SlideFiller tries the next column in the column box. If no column has text, the placeholder disappears. A line that holds only that placeholder is removed, and the lines below move up, so the slide has no extra gap.

For example, a slide has three lines, *Role*, *Phone*, and *Email*. A person without a phone number gets only two lines, with *Email* right below *Role*.

A cell with an Excel error such as `#N/A` counts as blank.

## Replace in notes too {#notes}

Notes are the text for the presenter, below the slide in PowerPoint. This check box appears only when the notes of the template slide contain placeholders.

- **Cleared** (at first): the notes are copied as they are, braces included.
- **Selected**: placeholders in the notes are replaced too. Names that appear only in the notes are in the **In the notes** group.

## Special cases {#special-cases}

- **No template yet.** The step shows *Choose a template in step 1 to see the text placeholders*.
- **The slide has no placeholders.** The step shows *This slide has no text placeholders*. If you think it has some, check [how to write placeholders](../../prepare/template.md#text-placeholders).
- **Placeholders in a layout or slide master** aren't in the list and aren't replaced. Move them to the slide itself.
- **You renamed a placeholder in PowerPoint.** See [Lost rules](lost-rules.md).

## Messages {#messages}

These messages are warnings. They don't stop you from running.

| Message | What it means and what to do |
|---|---|
| No column is assigned to this placeholder | The placeholder stays as written on every slide. Assign a column, or delete the placeholder from the template file |
| No chosen worksheet has the assigned columns, so the text will be empty | The column was renamed, or the worksheet with that column isn't chosen in [step 2](data.md) |
| The template slide no longer has this placeholder, so the column value will not appear anywhere | The name on the slide changed. See [Lost rules](lost-rules.md) |

## Related problems {#related-problems}

- [Text is left empty](../../../troubleshooting.md#texts-missing)
- [A placeholder stays as written on every slide](../../../troubleshooting.md#placeholder-unbound)
- [Braces are still on the created slides](../../prepare/template.md#unreplaced-text)
