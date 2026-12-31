---
title: Lost rules
sidebar_position: 7
---

A **rule** is your assignment of a column to a placeholder or a picture shape. A rule is lost when you edit the template file in PowerPoint and that name is no longer on the slide.

For example, you assigned the column *Name* to the placeholder `{{{Name}}}`. Then you open PowerPoint, change it to `{{{Full name}}}`, and save. SlideFiller reads the file again and can't find *Name* anymore.

SlideFiller doesn't delete the rule. It stays in step 3 or step 4 with a warning, so you can move it to the new name without setting it up again.

## What to do {#how-to-fix}

| To | Do this |
|---|---|
| Use the rule for the new name | Open **Move to another placeholder…** or **Move to another shape…**, and then choose the name |
| Get rid of it | Click **Remove rule** |
| Restore it as it was | Change the name back in PowerPoint and save |

The list to move to has only names that aren't set up yet. For a picture shape, the crop methods and the alternative picture move along with the columns.

If you leave it as it is, the run still works. The value of that column doesn't appear anywhere.

## When you change the slide or the template file {#other-changes}

- **Choose another slide of the same file.** Rules with a matching name on the new slide are kept. The others are set aside and come back if you choose the old slide again.
- **Choose another template file.** Text rules are kept for placeholders with the same name. You must set up the picture rules again. If the old file can't be read, for example because it was moved, all rules are kept.
