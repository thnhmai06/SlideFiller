---
title: The slide renderer
---

The pictures of the slides are not made by the daemon. A client starts `SlideFiller.Daemon render --file <path.pptx>`,
one process for each file, and talks to it over stdin and stdout: UTF-8 without BOM, one JSON object a line. Its logs go
to stderr, which the client has to read or discard.

```ts
// to the renderer
{ type: "need", slides: number[], first: boolean }   // slides from 1, the most urgent first
{ type: "drop", slides: number[] }                   // no answer
{ type: "close" }

// from the renderer
{ type: "drawn",  slide: number, path: string }      // a PNG file
{ type: "failed", slide: number, problem: Problem }  // this slide cannot be drawn
{ type: "failed", problem: Problem }                 // the file cannot be opened; the renderer ends with code 1
```

- A slide whose picture is stored is answered at once, without opening the file. Another one waits for its turn.
- `first: true` goes before all waiting slides; a newer such message goes before an older one. Slides of one message keep
  their order. `need` for a waiting slide only changes its place, and for a slide being drawn does nothing.
- `drop` cancels slides that wait. A slide being drawn is finished and answered.
- `close`, or the end of stdin, ends the renderer with code 0. Nothing is answered for what was waiting or being drawn.
- Wrong arguments end it with code 2. A line it cannot read is reported on stderr and skipped.
- The pictures are under `Previews` in the folder of the user (`SLIDEFILLER_USER_PATH`), one folder for each version of
  a file and each fallback font. Nothing but the client deletes them.
- A file that is saved while a renderer has it open is still drawn as it was: start another renderer for the new version.
