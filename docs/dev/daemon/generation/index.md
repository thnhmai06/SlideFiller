---
title: Slide generation
---

`Application.Generation` makes the presentations of a run. It is the only module that knows the workflow module and the
documents, the images and the network at the same time.

```mermaid
flowchart TB
    Q["generation.run"] --> C["Checker: what would be made,<br>what is in the way"]
    C -- "no problem" --> G["Generator starts one GenerationRun"]
    G --> J["One WorksheetJob<br>for each presentation"]
    J -- "a place in the queue" --> S["Slides: texts and pictures"]
    S --> P["Saves the presentation"]
```

| Page | What it explains |
|---|---|
| [The check before a run](/daemon/generation/check) | What `generation.check` finds, and how presentations are named |
| [Where a job goes on](/daemon/generation/resume) | How a job continues after a pause, a failure or a crash |
| [Making the slides](/daemon/generation/slides) | The loop over the rows, the working folder, memory, when it saves |
| [Texts](/daemon/generation/texts) | Which column fills a placeholder, and when a blank is a warning |
| [Pictures](/daemon/generation/pictures) | Which picture a shape gets, and what is prepared ahead |
| [Downloads and the network](/daemon/generation/network) | The cache, cloud links, a lost network, the speed limit |
| [Log lines and warnings](/daemon/generation/warnings) | What a warning means, and who writes which line |

How a presentation is written is in [Saving a presentation](/daemon/documents/saving), and how a picture is cut in
[Images](/daemon/images).

## The recipe

`Domain.Generation.Recipes.Recipe` is part of the request of a run: a flat list of `Mapping`s, with no graph and no ids.
One `Mapping` is one template slide with its text and image instructions, fed by one or more worksheets. `RowFilter` has a
closed set of shapes (`AllRowFilter`, `IndexRangeFilter`, `PartitionBlockFilter`). The daemon keeps no library of recipes.
An input read from the database goes through `RecipeNormalization`, which turns `null` lists into empty ones.
