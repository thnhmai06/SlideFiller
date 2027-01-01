---
title: Requests that make presentations
---

```ts
type GenerationRequest = {
  name: string, saveFolder: string, presentationType: "Pptx" | "Ppsx",
  allowLocalPaths: boolean,
  recipe: { mappings: Mapping[] }
}
type Mapping = {
  sources: { workbook: WorkbookFile, worksheet: string,
             usedColumns?: string[], rowFilter?: RowFilter }[],
  template: { path: string, slide: number },                 // slide from 1
  texts:  { placeholders: string[], columns: string[] }[],
  images: { shapes: string[], columns: string[], crops: Crop[], fallbackImagePath?: string }[],
  fillNotes: boolean                                         // replace placeholders in the speaker notes too
}
type WorkbookFile = { path: string, password?: string, separator?: string }
                             // separator of a .csv; left out: found among , ; | and tab
type RowFilter =
  | { mode: "All" }
  | { mode: "IndexRange", start: number, end: number }       // rows, from 1, both included
  | { mode: "PartitionBlock", partitionIndex: number, partitionCount: number }  // index from 0
type Point = { x: number, y: number }
type Crop =
  | { type: "Anchor", anchorRatio: Point, pivot: Point,
      anchorType: "Image" | "Face" | "Eyes" | "LeftEye" | "RightEye"
                | "Nose" | "Mouth" | "LeftMouth" | "RightMouth" }
  | { type: "Interest", interestType: "Attention" | "Entropy" | "Low" | "High" | "All" }
// A crop only cuts a picture to the proportions of its shape: the resolution stays. A common JPEG
// or PNG goes into the presentation whole, with a crop as PowerPoint makes it. Any other picture goes in as a PNG of the
// part that is shown. Neither has metadata.

// One for each mapping and worksheet, in the order of the recipe.
// The presentation is {saveFolder}/{template}/{workbook}/{worksheet}{ext}, with the names of the run tree.
type CheckedWorksheet = {
  workbook: string, worksheet: string, presentation: string,
  rows: number | null,                                       // after the filter; null when unreadable
  problems: Problem[],                                       // block the run
  warnings: Problem[]                                        // do not
}
type CheckResult = {
  problems: Problem[],                   // of the whole run: Generation.NameMissing, NameTaken, TemplateRepeated
  worksheets: CheckedWorksheet[]
}

generation.check    GenerationRequest  ->  CheckResult
generation.run      GenerationRequest  ->  { run: Name }
```

- `generation.check` answers "if I started now, which presentations would be made and what is in the way?". It creates nothing
  and remembers nothing. It returns one item for each chosen worksheet, in the order of the recipe, with all its problems.
- `generation.run` checks again, because files may have changed since. If any item has a problem, or the run has one, it starts
  nothing and fails with `Generation.CheckFailed`, which carries both lists. Otherwise it starts the run and returns its
  name. Of two clients asking for one name, one gets it.
- The daemon does not watch files or remember a form. It becomes responsible at `generation.run`, with the input it gets
  there.
- The new run is last in the queue. Its input is stored, so later changes to the form do not touch it.
- When the connection breaks after you sent `generation.run`, do not send it again. Look in `run.list`.
