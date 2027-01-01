---
title: State and messages
---

The app holds no truth of its own: what it shows of runs, settings and updates is a copy of what the daemon says.

## The mirror

The mirror (`daemon/mirror.ts`) holds the runs, the settings and the update as the daemon tells them. It reads
everything again after a lost connection. Of the events that come during that read, it applies those with a newer revision
than the answer. Nothing guesses what the daemon will do.

What was not shown yet when the connection is lost is dropped: it would pass for something read after it.

## Large runs

Events come in batches, components subscribe to the least they need, rows are memoised and long lists
draw only what is visible. A worksheet that never came near is an empty row (`use-near.ts`), in New too, so dragging
and the order still see all rows. What moves many rows at once reads all sizes before it writes any (`leaving.tsx`):
one row after the other lays the page out for each. A run of 20,000 worksheets has to stay smooth.

## Batches of messages

Rust passes the first message on at once and collects those that follow for
16 ms (`pipe.rs`), because each delivery runs a script in the page and a run sends thousands of messages a second. The
page shows a change that comes alone at once, and more of them at most every 100 ms (`lib/pace.ts`). What moves all the
time, such as a progress bar or the light on Run, moves with `transform` or `opacity`: a new width lays the page out in
every frame, and a moving background paints it, also while the user scrolls.

## Frames on Wayland

On Wayland, `frames.rs` keeps the frames in step with the screen. WebKitGTK paints with OpenGL, and GTK 3 asks the
compositor when to draw next only after painting with cairo. Without that the window is drawn 60 times a second whatever
the screen has, and scrolling judders on one of 144 Hz. The module asks in every paint and holds the frame clock until the
answer, or for 100 ms while nobody sees the window, such as a minimized one. GTK has no public way to hold the clock, so it
goes through the private class of the clock, which is the same in all of GTK 3.24, and does nothing with another version or
on X11.
