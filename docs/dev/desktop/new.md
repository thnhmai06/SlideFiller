---
title: The New tab
---

The feature `src/features/create` holds the form of a run. Until **Run** is pressed, the form exists in the app only.

## Boxes

New is built of boxes, one for each template slide, each with its workbooks and their worksheets
(`features/create/draft.ts`). No two boxes have the same slide: the picker greys it, and the daemon's
`Generation.TemplateRepeated` blocks the run. A workbook that several boxes have is read once and its password asked once,
while ticks and row filters stay with the box (`draft-store.ts`). A template dropped into the window makes a box, a workbook
goes into the open one. A draft of an earlier build is not taken over.

## Suggested columns

Columns are suggested by their names. The one named like the target comes first, then those that share the most letters with
it. For a picture, the columns with a word such as *photo*, *ảnh* or *link* come before the latter (`isPictureColumn` in
`features/create/draft.ts`). The words are listed in `source.md` of the documentation too, so change both.

## The save folder

The save folder of a run starts empty, and is empty again after each run. Without one nothing is checked.

## The light around Run

The button glows while a run can start. Once pressed it is off, and the light goes clockwise around the footer (`busy` of
`StickyFooter`) until the daemon has the run. The run is sent after the first round at the earliest, so the light is always
seen. It stops while the user is asked about files to replace, and goes on after a yes. Without motion nothing waits.

## The locked draft

The draft is locked while a run is started, from the press of Run until the daemon has answered (`locked` of the
draft store, `features/create/draft-store.ts`). The store takes no edit then, whoever asks; what the files say still
arrives, and the request already made does not change. The controls that edit are disabled (`useLocked`, or a `Frozen`
fieldset), and what only shows or folds is not. A lost connection unlocks it although the run may have started; if it
did, a draft edited since is kept.
