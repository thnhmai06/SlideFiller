# The desktop app

`clients/desktop` is a Tauri 2 app. Its Rust side only does what a web page cannot: it carries the messages of the pipe as
opaque text, starts the daemon, opens files and dialogs, and draws the tray, the taskbar and the notifications. Everything
that has a meaning is TypeScript: the contract, the state, the texts and what a notification says. So it can be tested
without a window.

```
src/app/         start, top bar, tabs, `desktop.ts` (what the title, tray, taskbar and notifications say)
src/features/    create, runs (Progress and Results), settings, about; a feature never imports another
src/components/ui/  shared components, each with its stories
src/daemon/      the contract, the client, the mirror of the daemon's state
src/platform/    what is behind the page: `tauri.ts`, or a fake for stories
src/services/    what the features share: navigation, preferences, leaving
src/i18n/        en and vi, one file for each feature
```

- **The mirror** (`daemon/mirror.ts`) holds the runs, the settings and the update as the daemon tells them. It reads
  everything again after a lost connection and applies an event only when its revision is newer. Nothing guesses what the
  daemon will do.
- **No text in the code.** Every text shown is in `src/i18n`. English is the default and the source of the types, so a
  text missing in Vietnamese does not compile. A `Problem` gets its text from its name, never from `message`.
  A sentence puts names from outside the app in quotation marks: files, folders, worksheets, columns, shapes, runs. Names
  of the app itself, such as a tab, step, setting or button, stand in italics instead: `own` marks them in
  the text and `Sentence` draws it. Titles, labels and the notifications of the system have neither.
- **A run is a tree** in Progress and Results: run, template slide, workbook, worksheet, row. A run always shows its
  template slides, also with one. There is no command for a template or a workbook: theirs go to the worksheets under
  them. A name is unique inside its parent only, so what keys or compares a worksheet takes its template too (`keyOf`).
  A vertical line marks each open level while the pointer is on the run, and only the innermost one otherwise
  (`.kit-run__body` in `ui-kit.css`).
- **One of a kind is open at a time**, and what is opened is scrolled into view (`reveal` of `Fold`). The preview of the rows
  in New is the exception: the page stays where it is.
- **Large runs.** Events come in batches, components subscribe to the least they need, rows are memoised and long lists
  draw only what is visible. A worksheet that never came near is an empty row (`use-near.ts`), in New too, so dragging
  and the order still see all rows. What moves many rows at once reads all sizes before it writes any (`leaving.tsx`):
  one row after the other lays the page out for each. A run of 20,000 worksheets has to stay smooth.
- **Messages reach the page in batches.** Rust passes the first message on at once and collects those that follow for
  16 ms (`pipe.rs`), because each delivery runs a script in the page and a run sends thousands of messages a second. The
  page shows a change that comes alone at once, and more of them at most every 100 ms (`lib/pace.ts`). What moves all the
  time, such as a progress bar, moves with `transform`: a new width lays the page out in every frame.
- **The app draws the slides itself**, with `@aiden0z/pptx-renderer`, loaded with the first template. Rust hands it the
  bytes (`read_template`, presentations only). `slide-decks.ts` reads each version of a file (path and time) once, counts its
  uses and drops it with the last one; no timer keeps it. It draws one slide at a time, the one looked at first. Only slides
  in view are drawn, and the strip behind the preview dialog is dropped while the dialog is open. A skeleton fills the place
  until the slide is there; one that cannot be drawn says so, between the frames of its picture shapes. A read that failed,
  as of a file that is still being saved, is not kept: the next draw reads again.
- **A template is untrusted.** A slide lives in an `inert` shadow tree, its links have no address, external media is
  blocked and what the file may unpack is limited (`pptx-deck.ts`). That limit goes by the sizes the file declares, so
  `read_template` first unpacks every entry and refuses a file with one that is larger (`archive.rs`). The content security policy allows `blob:` images for
  the pictures inside a slide.
- **The zoom of the preview** stretches the drawn slide while the wheel or a pinch moves it and sets the real size once it
  rests, which draws it sharp (`peek-zoom.ts`).
- **The splash can be skipped at any time**, with a click or any key. The app already runs behind it, and its screens
  show skeletons until the daemon answers.
- **Run glows while a run can start.** Once pressed it is off, and the light goes clockwise around the footer (`busy` of
  `StickyFooter`) until the daemon has the run. The run is sent after the first round at the earliest, so the light is always
  seen. It stops while the user is asked about files to replace, and goes on after a yes. Without motion nothing waits.
- **The theme** spreads from the button with a view transition on Windows and macOS. On Linux the colours fade
  (`app/theme.ts`): a view transition can end the process of WebKitGTK, and nothing tells beforehand on which machine.
- **Motion can be turned off** in the settings (`still` of the preferences). `data-still` on the page then stops every CSS
  animation but those of the splash and the logo (`tokens/base.css`), and code that moves something asks `isStill()` first.
  It is also true when the system asks for less motion.
- **New is built of boxes**, one for each template slide, each with its workbooks and their worksheets
  (`features/create/draft.ts`). No two boxes have the same slide: the picker greys it, and the daemon's
  `Generation.TemplateRepeated` blocks the run. A workbook that several boxes have is read once and its password asked
  once, while ticks and row filters stay with the box (`draft-store.ts`). A template dropped into the window makes a box, a workbook
  goes into the open one. A draft of an earlier build is not taken over.
- **Columns are suggested by name.** The one named like the target comes first, then those that share the most letters with
  it. For a picture, the columns with a word such as *photo*, *ảnh* or *link* come before the latter (`isPictureColumn` in
  `features/create/draft.ts`). The words are listed in the user guide too, so change both.
- **The save folder of a run starts empty**, and is empty again after each run. Without one nothing is checked.
- **Quitting goes through `services/leaving.ts`**, from the tray, the window and an update. It asks nothing: it stops
  the daemon, which pauses the runs, and they can go on the next time. Quit in the Dock of macOS ends the app without the
  page, so there the Rust side tells the daemon (`Pipe::stop_daemon`).
- **Closing the window is quitting**, unless the setting is on (it is off by default) and there is a tray. Then the window
  hides in the tray, and on macOS in the Dock, where the app has no tray icon.
- The preferences of the app are in `Settings/DesktopSettings.json` beside those of the daemon, and the draft of New
  is in `Settings/Draft.json`, without passwords. Nothing a user would miss belongs in the storage of the web view: it does
  not go with a portable copy. [Releases](releases.md) says where the folder is.
- `SLIDEFILLER_PIPE`, `SLIDEFILLER_DAEMON` and `SLIDEFILLER_USER_PATH` run the app beside the installed one.
- The content security policy is in `tauri.conf.json`. Another address the page loads from has to be added there; links
  open in the browser through `shell_open_page`, `https` only.

Tests: logic with Vitest, components as Storybook stories (which also check accessibility), and the app against a real
daemon with Playwright. In the last, `e2e/platform.ts` takes the place of Tauri in a browser. `cargo test` covers the Rust
side. The tray, the taskbar and the notifications are tried by hand.
