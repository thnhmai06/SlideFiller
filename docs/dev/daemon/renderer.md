---
title: The slide renderer
---

`SlideFiller.Daemon render --file <pptx>` draws the slides of one presentation for the app, as PNG files. It is another
process of the same exe, because Syncfusion holds much memory and the daemon must not. It takes no lock and has no log
file, database or pipe: it reads lines from stdin and writes lines to stdout
([messages](/protocol/slide-renderer)), and logs on stderr. Any number of them run at once, also of
one file, beside the daemon.

| Project | What it does |
|---|---|
| `Hosts.Renderer` | The way in: arguments, container, stdin, stdout. No rule of its own |
| `Application.Renderer` | `SlideQueue`: what to draw next, priority, cancellation, the collection when idle |
| `Infrastructure.Renderer` | Syncfusion, the open presentations, fonts, the pictures on the disk. The only project with Syncfusion and SkiaSharp |

## Queue

A slide with a stored picture is answered without opening the file. Each waiting slide has its own
cancellation token, which `drop` cancels; a slide being drawn is finished. Up to `preview.maxConcurrentPreviews` slides
are drawn at once, each on its own open presentation, and another one is opened only when a slide is left without.
After something was drawn, one full compacting collection runs once the queue has been quiet for thirty seconds: nothing
waits, nothing is drawn and nothing was asked for.

## One presentation, one thread

A Syncfusion presentation can only be drawn on the thread that opened it; on another
one the layout throws `NullReferenceException`. `OwnThread` gives each open presentation its thread.

## One version of the file

The file is read once, whole, when the first picture is missing, and every open presentation is made
from those bytes. The pictures are filed under
`Previews/{hash of the path}/{last write time}-{hash of the fallback font}/{slide}.png` of the version that was read. A
file saved during the reading is read again. Before the file is read, the folder of its current version is looked in. A
picture is written beside its name and moved. The renderer never deletes another folder; **the app empties `Previews`**
when it starts, and the daemon never touches it.

## End

`close` or the end of stdin cancels what waits and ends the process without waiting for a slide being drawn.
`SfSlideRenderer.Dispose` waits only for a picture that is being written, and none is written afterwards. An exception nobody
foresaw, such as running out of memory, ends the answers: the process ends with a non-zero code and the error on stderr, so
the app never waits for a picture that will not come.

## Settings and license

The settings are read once, from `UserSettings.json`, and never written: a missing or broken file gives the defaults.

The build puts the Syncfusion key (`SYNCFUSION_LICENSE_KEY`) into `Infrastructure.Renderer`, obfuscated in a
Release build. Without a key the pictures carry a trial watermark. Syncfusion is not compiled ReadyToRun, to keep the
package small.
