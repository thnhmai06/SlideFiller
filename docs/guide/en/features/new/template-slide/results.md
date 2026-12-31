---
title: 5. Output
sidebar_position: 5
---

Step 5, **Output**, lists the presentations that are about to be created from this template slide. This is where you check one last time before you click **Run**. No file is created in this step.

![Step 5 with two presentations to create](/img/en/step-5.png)

## Parts {#parts}

| No. | Part | What it shows |
|---|---|---|
| 1 | Mark at the start of the row | OK, warning, or problem |
| 2 | Path | Where the file is saved |
| 3 | **From worksheet …** | The worksheet used to create the file. Click it to go to that worksheet in step 2 |
| 4 | Slide count | The number of slides the file will have |

If there are two or more workbooks, the rows are grouped by file.

## Where files are saved {#where-files-go}

In the [save folder](../run-info.md#save-folder), SlideFiller creates a folder for each template file, and inside it a folder for each workbook. Each worksheet is a presentation named after the worksheet.

For example, with `TeamCard.pptx` and `Staff.xlsx`, which has two worksheets:

```text
Save folder/
└── TeamCard/
    └── Staff/
        ├── Design.pptx
        └── Support.pptx
```

| Case | Name used |
|---|---|
| A `.csv` file | The presentation is named after the file, such as `TeamCard/Guests/Guests.pptx` |
| One template file used for several slides | One folder for each slide, such as `TeamCard - slide 1` and `TeamCard - slide 3` |
| Two different files with the same name | A number is added at the end, such as `Staff (1)` |
| A worksheet name has a character that can't be used in a file name | The character changes to `_` |

## When the list is empty {#empty-list}

- *Set up at least one replacement to continue*: no column is assigned in step 3 or step 4.
- *No presentations will be created*: you haven't chosen a [save folder](../run-info.md#save-folder), or no worksheet in [step 2](data.md) has rows to use.

## Messages {#messages}

| Message | Type | What to do |
|---|---|---|
| This file already exists in the folder; the new run will replace it | Warning | If you want to keep the old file, choose another save folder. The app also asks you again when you click **Run** |
| The path is longer than 259 characters | Warning | Windows only. PowerPoint may not open the file. Choose a save folder with a shorter path |
| An active run also writes to this file | Problem | Click the link to see that run. Wait for it to finish, stop it, or choose another save folder |
| The output file is also an input file | Problem | The file about to be created is a template file, workbook, or alternative picture of the run. Choose another save folder |

Each row shows only one message, and a problem comes before a warning. If something else remains after you fix it, the next message appears.
