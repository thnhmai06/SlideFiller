---
title: Texts, theme and motion
---

The words are in `src/i18n`, the look in `src/styles`, and what a user picks about both in `services/preferences.ts`.

## Texts

Every text shown is in `src/i18n`. English is the default and the source of the types, so a
text missing in Vietnamese does not compile. A `Problem` gets its text from its name, never from `message`.
A sentence puts names from outside the app in quotation marks: files, folders, worksheets, columns, shapes, runs. Names
of the app itself, such as a tab, step, setting or button, stand in italics instead: `own` marks them in
the text and `Sentence` draws it. Titles, labels and the notifications of the system have neither.

## Theme

The theme spreads from the button with a view transition on Windows and macOS. On Linux the colours fade
(`app/theme.ts`): a view transition can end the process of WebKitGTK, and nothing tells beforehand on which machine.

## Motion

Motion can be turned off in the settings (`still` of the preferences). `data-still` on the page then stops every CSS
animation but those of the splash and the logo (`tokens/base.css`), and code that moves something asks `isStill()` first.
It is also true when the system asks for less motion.

## Splash

The splash can be skipped at any time, with a click or any key. The app already runs behind it, and its screens
show skeletons until the daemon answers.
