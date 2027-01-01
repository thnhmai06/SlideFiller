---
title: Slide previews
---

The page shows slides it did not draw. What the renderer does is in [The slide renderer](/daemon/renderer), and its
messages are in [the protocol](/protocol/slide-renderer).

```mermaid
sequenceDiagram
    participant P as Page
    participant R as Rust
    participant D as Renderer
    P->>R: open a renderer for TeamCard.pptx
    R->>D: start render --file
    P->>D: need 1 to 4 (through Rust)
    D-->>P: drawn 1, the path of a PNG
    Note over P: the user scrolls on
    P->>D: drop 4, need 5 to 8
    D-->>P: drawn 2, 3, 5 …
    P->>D: close, once every slide has an answer
```

## Renderers

A renderer is the daemon's program started as
`render --file <presentation>`, one for each file and with no limit on their number. It takes one JSON message a line on
its input (`need`, `drop`, `close`) and answers on its output (`drawn` with the path of a picture, `failed`). The app
starts them, not the daemon.

## What Rust does

Rust only carries (`renderer.rs`): it starts a renderer for a file the app may open, writes lines to it, hands its
lines to the page and tells when it ended. The input of a renderer is a pipe that only the app holds, so it ends with the
app however the app ends. The app ends them all when the page is loaded again, when it quits and before it restarts for
an update, which cannot replace a program that runs; one that does not go in a few seconds is killed.

## What is drawn, and when

The page decides what is drawn (`features/create/slide-previews.ts`). A view says which slide it shows; the slides
in view and three on each side are asked for, the one in the preview dialog and those in view first. Only what changed
is sent, at most once a frame, and only pictures of that window are in the DOM. A picture known in this session is shown
without asking. Nothing is asked for a file that no box has, also while the view of a removed box is still there. A
renderer is closed when no box has its file, when the file was saved again, or when every slide has
an answer, and after a change of the fallback font or of the number of slides drawn at once, which it reads when it
starts. A new font also forgets the pictures.

## A slide without a picture

It says *No preview*. A slide that failed, a file that cannot be opened and a renderer that
ended by itself are not tried again until no box has that file.

## Where the pictures are

The pictures are in `Previews` of the data folder, which the app empties when it starts, in the one instance that
stays. That folder is all the page may load with the asset protocol.

## Zoom

The zoom of the preview changes with every event and keeps the point under the pointer in place (`peek-zoom.ts`). A
notch of the wheel is 25 %, and a pinch scales freely. There is one size of picture, so it blurs when zoomed far.
