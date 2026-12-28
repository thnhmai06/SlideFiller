---
title: Run information
---

The upper part of **New** holds what counts for the whole run: its name, where the files go, their format, and the template slides it uses.

![The run information](/img/en/run-info.png)

## Run name

The name tells the run apart in **Progress** and **Results**, and is also the name of its log. It can have up to 100 characters.

Until you type one, the run takes the file name of the first template, with (2), (3) and so on behind it if that name is taken. Empty the field to go back to this.

The name has to be unique. To use one again, delete the old run from [Results](results.md#deletion) first.

## Save folder

Type a full path, such as `D:\Slides`, or click **Choose…**. The folder is made if it does not exist. SlideFiller makes a folder in it for each template, in that one for each workbook, and in that a file for each worksheet:

```text
Save folder/
└── TeamCard/             the template
    └── Staff/            the workbook
        ├── Design.pptx   the worksheet
        └── Support.pptx
```

If a run uses several slides of one template file, the number of the slide is added to the name of the folder, such as `TeamCard - slide 2`.

A line under the field tells you when the path cannot be used:

| Message | Cause |
|---|---|
| Enter a full path | The path starts in the middle, such as `Slides\May` |
| A path cannot contain `< > " \| ? *` | One of these characters is in the path, or a colon that does not follow the drive letter |
| A folder or file name cannot end with a space or a dot | Windows drops these, so the folder would get another name |
| Windows does not allow the name | Names such as `CON` and `NUL` are reserved |
| … longer than 255 characters | A single folder or file name is too long |
| Cannot write to this folder | You have no right to write there, or the drive is not connected |

The field is empty again after each run, so that you do not write over the last results by accident.

## File format

- `.pptx` is a normal presentation.
- `.ppsx` opens as a slide show. To edit it, open it from within PowerPoint.

The choice applies to all files of the run.

## Picture paths on this computer

**Allow pictures from this computer** lets cells name pictures by their path, such as `D:\Photos\laura.jpg`. While it is off, only links are used.

It is off at first, so that a workbook from someone else cannot put files of yours on a slide unnoticed.

## List of template slides

Under the run information are the template slides of the run, with their number. Each one has its own data and its own replacements, so a single run can make cards from one slide and certificates from another.

**Adding.** Drag templates into the window, or click **Add template file**. You can add several at once. To use a second slide of the same file, click **Add template file** and choose it from the list: it comes in with the first slide that is still free. A file with no free slide is not listed. **Choose another file…** at the end of the list opens the file dialog. A slide can be used only once in a run.

Workbooks you drag into the window go to the template slide that is open. Files of another kind, and workbooks that slide already has, are skipped, and a notice tells you so.

**Search template slides** narrows the list down while you type. Accents and small gaps do not matter.

**Files saved in the meantime.** When you change a workbook or a template in another program and come back, the app reads it again by itself and tells you so for a few seconds. Your settings stay.

### Heading of a template slide

Click the heading to open or close a template slide. One is open at a time.

| Part | What it does |
|---|---|
| Name | The template file and the number of the slide. When two files have the same name, the folder is shown too |
| Summary | The number of presentations and slides, or what it is waiting for: **Reading the file…**, **Password required**, **File not found**, **Cannot read the file** |
| Warnings and problems | How many there are in this template slide |
| **Copy to…** | [Copies the setup](#same-setup-for-other-template-slides) to other template slides. It needs at least two |
| **Remove template slide** | Takes it out of the run with its data and replacements. The files stay on your computer. You are asked first if you have already set something up |

Inside are five steps, one open at a time. While a step is closed, its line sums up what you chose. The next pages describe them one by one.

### Same setup for other template slides

Set up one template slide, then click **Copy to…** on it. The window lists the others and says whether each comes from the **same template file** or **another template file**. One whose template is still being read, or cannot be read, cannot be chosen.

Search by file name, tick the ones you want, or tick **Select all**, then click **Copy settings**. You are asked once more if old settings would be overwritten.

| Copied | What happens to it |
|---|---|
| Data | The workbooks, the chosen worksheets and the rows to use replace those of the other template slide |
| Replacements | Only placeholders and pictures of the same name get them |

The other template slide itself stays as it is.

## Clear all

**Clear all**, at the top right, empties the whole page. Tick **Only remove the template slides** to keep the name, folder and format. This cannot be undone. Files on your computer are not touched.
