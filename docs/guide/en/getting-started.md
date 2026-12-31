---
title: Getting started
sidebar_position: 3
---

In this lesson, you make staff cards for seven people in two teams. You end up with two presentations, one for each team. It takes about ten minutes.

If you don't have the app yet, [install it](install.md) first.

## 1. Download the sample files {#1-sample-files}

Download these two files to the same folder:

- [`Staff.xlsx`](pathname:///SlideFiller/samples/Staff.xlsx) is the data file. It has two worksheets, *Design* and *Support*, with the columns Name, Role, City, Email and Photo.
- [`TeamCard.pptx`](pathname:///SlideFiller/samples/TeamCard.pptx) is the template file. Its slide has **placeholders**, spots that are replaced with text: `{{{Name}}}`, `{{{Role}}}`, `{{{City}}}`, `{{{Email}}}`, and a round picture named *Photo*.

Photos: [WOCinTech Chat](https://www.flickr.com/photos/wocintechchat/), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), cropped.

Open them to see how the two files fit together, then close them. The portraits are links to this website, so your computer needs to be online.

## 2. Add the template file {#2-template}

Open SlideFiller. You're on the **New** tab.

![The New tab before anything is added](/img/en/new-empty.png)

Click **Add template file** and choose `TeamCard.pptx`, or drag the file into the window. The run takes its name from the file name. You can type another name.

At **Save folder**, click **Choose…** and pick where to save the presentations.

The template slide now shows five steps. Step 1, **Template**, already has the only slide of the file selected, so you don't need to do anything there.

![Step 1 with the template slide](/img/en/step-1.png)

## 3. Add the data file {#3-workbook}

Open step 2, **Data**, click **Add workbook** and choose `Staff.xlsx`. Both worksheets are already selected. Each worksheet becomes one presentation.

![Step 2 with the data file and its two worksheets](/img/en/step-2.png)

## 4. Say which column goes where {#4-columns-for-text-and-pictures}

Open step 3, **Replace Text**. Each placeholder of the slide has a box. Click the column that goes into it: **+ Name** under *Name*, **+ Role** under *Role*, and the same for the other boxes.

![Step 3 with a column for each placeholder](/img/en/step-3.png)

Open step 4, **Replace Pictures**. Click the round picture on the slide, then click **+ Photo** at **Picture column**. Leave **Crop methods** as it is: SlideFiller finds the face by itself and crops the photo to fit the round shape.

![Step 4 with the column Photo chosen](/img/en/step-4.png)

## 5. Check and run {#5-final-check-and-run}

Step 5, **Output**, lists the files you're about to get: `Design.pptx` with 4 slides and `Support.pptx` with 3 slides.

![Step 5 with the two presentations](/img/en/step-5.png)

Click **Run**. The app switches to **Progress**, where you can watch the slides being made.

![A run at work](/img/en/progress.png)

When it's done, the run moves to **Results**. Open the folder from there. You see:

```text
TeamCard/
└── Staff/
    ├── Design.pptx
    └── Support.pptx
```

## Next steps {#next-steps}

Open a presentation and compare it with the data file: each row is one slide. Then try it with your own files:

- [Workbook](features/prepare/data-file.md) explains how your table of data should be laid out.
- [Template file](features/prepare/template.md) shows how to turn a slide you have into a template.
- [Features](features/index.md) describes each part of the app.
