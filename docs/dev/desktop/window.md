---
title: Window, quitting and stored data
---

How the app ends, and what it leaves on the disk.

## Quitting

Quitting goes through `services/leaving.ts`, from the tray, the window and an update. It asks nothing: it stops
the daemon, which pauses the runs, and they can go on the next time. Quit in the Dock of macOS ends the app without the
page, so there the Rust side tells the daemon (`Pipe::stop_daemon`).

## A part that cannot be drawn

An error while React draws takes the whole page down. `ErrorBoundary` (`app/error-screen.tsx`, set in `main.tsx` around
the services) shows a screen in its place, with a reload and the export of the logs. The screen uses no store and no
daemon, as those may be what failed. The error, its stack and the components it went through are written to
`Logs/App/App.log` (`log_failure`), which the exported logs hold. Only the last failure stays there, at most 64 KB, and
nothing of the props or the state. It is not in `Logs/System`, where the daemon keeps only its newest logs.

## The daemon of the app

The daemon the app starts ends with the app. The app holds the daemon's standard input open and writes nothing to it
(`Launcher`), so a crash of the app pauses the runs. A daemon that was running already does not end with a
crash of the app, but quitting the app stops it too.

## Closing the window

Closing the window is quitting, unless the setting is on (it is off by default) and there is a tray. Then the window
hides in the tray, and on macOS in the Dock, where the app has no tray icon.

## What is stored

- The preferences of the app are in `Settings/DesktopSettings.json` beside those of the daemon, and the draft of New
  is in `Settings/Draft.json`, without passwords. [Packages and updates](/delivery/packages) says where the folder is.
- The web view keeps its data in `WebView` of the data folder. On macOS it keeps nothing, as macOS does not let an app
  choose the place. So nothing a user would miss belongs in the storage of the web view.
- `SLIDEFILLER_PIPE`, `SLIDEFILLER_DAEMON` and `SLIDEFILLER_USER_PATH` let a build of your own use another
  daemon and data folder than the installed app. The two do not run at once: the second only brings up the window of the first.

## What the page may load

The content security policy is in `tauri.conf.json`. Another address the page loads from has to be added there; links
open in the browser through `shell_open_page`, `https` only.
