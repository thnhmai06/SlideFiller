---
title: Your first run
---

In this tutorial you make staff cards for seven people in two teams. You end up with two presentations, one for each team.

## 1. Sample files

Download both files into the same folder:

- [`Staff.xlsx`](pathname:///SlideFiller/samples/Staff.xlsx), the workbook. It has the worksheets *Design* and *Support*, with the columns Name, Role, City, Email and Photo.
- [`TeamCard.pptx`](pathname:///SlideFiller/samples/TeamCard.pptx), the template. Its slide has the placeholders `{{{Name}}}`, `{{{Role}}}`, `{{{City}}}` and `{{{Email}}}`, and a round picture named *Photo*.

Photos: [WOCinTech Chat](https://www.flickr.com/photos/wocintechchat/), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), cropped.

Open them to see how they fit together, then close them again. The photos are links to this site, so you need to be online.

## 2. Template

Open SlideFiller. You are on the **New** tab.

![The New tab before anything is added](/img/en/new-empty.png)

Click **Add template file** and choose `TeamCard.pptx`, or drag the file into the window. SlideFiller names the run after the template; you can type another name.

Next to **Save folder**, click **Choose…** and pick where the presentations should go.

The template slide now shows five steps. Step 1, **Template**, already has the only slide of the file, so there is nothing to do there.

![Step 1 with the template slide](/img/en/step-1.png)

## 3. Workbook

Open step 2, **Data**, click **Add workbook** and pick `Staff.xlsx`. Both worksheets are already selected.

![Step 2 with the workbook and its two worksheets](/img/en/step-2.png)

## 4. Columns for text and pictures

Open step 3, **Replace Text**. Each placeholder of the slide has a box. Click the column that belongs in it: **+ Name** under *Name*, **+ Role** under *Role*, and so on.

![Step 3 with a column for each placeholder](/img/en/step-3.png)

Open step 4, **Replace Pictures**. Click the round picture on the slide, then **+ Photo** under **Picture column**. Leave the crop methods as they are.

![Step 4 with the column Photo chosen](/img/en/step-4.png)

## 5. Final check and run

Step 5, **Output**, lists what you are about to get: `Design.pptx` with 4 slides and `Support.pptx` with 3.

![Step 5 with the two presentations](/img/en/step-5.png)

Click **Run**. The app switches to **Progress**, where you can watch the slides being made.

![A run at work](/img/en/progress.png)

When the run is over it moves to **Results**. Open the folder from there. You find:

```text
TeamCard/
└── Staff/
    ├── Design.pptx
    └── Support.pptx
```

## Next steps

Use your own files. [Workbook preparation](prepare-workbook.md) explains what SlideFiller expects of your data, and [Template preparation](prepare-template.md) shows how to turn a slide of yours into a template.
