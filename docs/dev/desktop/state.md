# State and messages

The app holds no truth of its own: what it shows of runs, settings and updates is a copy of what the daemon says.

## The mirror

The mirror (`daemon/mirror.ts`) holds the runs, the settings and the update as the daemon tells them. It reads
everything again after a lost connection and applies an event only when its revision is newer. Nothing guesses what the
daemon will do.

## Large runs

Events come in batches, components subscribe to the least they need, rows are memoised and long lists
draw only what is visible. A worksheet that never came near is an empty row (`use-near.ts`), in New too, so dragging
and the order still see all rows. What moves many rows at once reads all sizes before it writes any (`leaving.tsx`):
one row after the other lays the page out for each. A run of 20,000 worksheets has to stay smooth.

## Batches of messages

Rust passes the first message on at once and collects those that follow for
16 ms (`pipe.rs`), because each delivery runs a script in the page and a run sends thousands of messages a second. The
page shows a change that comes alone at once, and more of them at most every 100 ms (`lib/pace.ts`). What moves all the
time, such as a progress bar, moves with `transform`: a new width lays the page out in every frame.
