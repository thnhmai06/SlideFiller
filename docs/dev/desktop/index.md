---
title: The desktop app
---

`clients/desktop` is a Tauri 2 app. Its Rust side only does what a web page cannot: it carries the messages of the pipe as
opaque text, starts the daemon and the slide renderers, opens files and dialogs, and draws the tray, the taskbar and the
notifications. Everything that has a meaning is TypeScript: the contract, the state, the texts and what a notification says.
So it can be tested without a window.

```
src/app/         start, top bar, tabs, `desktop.ts` (what the title, tray, taskbar and notifications say)
src/features/    create, runs (Progress and Results), settings, about; a feature never imports another
src/components/ui/  shared components, each with its stories
src/daemon/      the contract, the client, the mirror of the daemon's state
src/platform/    what is behind the page: `tauri.ts`, or a fake for stories
src/services/    what the features share: navigation, preferences, leaving
src/i18n/        en and vi, one file for each feature
```

## How a message travels

```mermaid
flowchart LR
    D[Daemon] <-- "named pipe" --> P["pipe.rs<br>frames, batches"]
    P <--> T["platform/tauri.ts"]
    T <--> C["daemon/<br>client and mirror"]
    C --> F["features/<br>show it"]
    F -- "what the user did" --> C
    C --> W["app/desktop.ts"]
    W -- "title, taskbar,<br>notifications" --> S["shell.rs"]
```

## Pages

| Page | What it explains |
|---|---|
| [State](/desktop/state) | The copy of the daemon's state, and how it stays fast with large runs |
| [New](/desktop/new) | The form of a run |
| [Slide previews](/desktop/previews) | Who draws the slides, and when |
| [Progress and Results](/desktop/runs) | The tree of a run |
| [Texts and look](/desktop/texts-and-look) | Languages, theme, motion |
| [Window, quitting and stored data](/desktop/window) | How the app ends, and what it keeps |

## The Rust side

| File in `src-tauri/src` | What it does |
|---|---|
| `lib.rs` | Puts the app together |
| `daemon.rs` | Finds and starts the daemon |
| `pipe.rs`, `peer.rs` | Carry the messages, and make sure that the other end belongs to the same user |
| `renderer.rs` | Starts the slide renderers and carries their lines |
| `folder.rs` | Chooses the data folder |
| `files.rs` | Dialogs, opening files and folders |
| `preferences.rs` | The preferences and the draft on the disk |
| `shell.rs` | Title, tray, taskbar, notifications |
| `linux.rs`, `windows.rs` | What a system needs beyond Tauri |
| `frames.rs` | Keeps the frames in step with the screen on Wayland |

## Tests

Logic is tested with Vitest, components as Storybook stories (which also check accessibility), and the app against a real
daemon with Playwright. In the last, `e2e/platform.ts` takes the place of Tauri in a browser. `cargo test` covers the Rust
side. The tray, the taskbar and the notifications are tried by hand.
