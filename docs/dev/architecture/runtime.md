---
title: Processes, start and stop
---

Up to three kinds of process run at once, all on the user's computer and none of them elevated.

```mermaid
flowchart LR
    subgraph app["SlideFiller desktop"]
        W["Web view: the page"] <--> T["Rust side"]
    end
    subgraph daemon["SlideFiller.Daemon serve"]
        S["Pipe, queue, jobs"]
    end
    subgraph renderers["SlideFiller.Daemon render, one for each open file"]
        R["Syncfusion"]
    end
    T <-- "named pipe" --> S
    T -- "holds its stdin" --> S
    T <-- "stdin and stdout" --> R
    S --> DB[("Runs, settings, logs")]
    R --> PV[("Previews")]
```

| Process | How many | Ends when |
|---|---|---|
| Desktop app | One instance | The user quits |
| Daemon | One for each pipe, so one for each user | It is asked to, or whoever started it is gone |
| [Slide renderer](/daemon/renderer) | One for each file the app shows | The app closes it or is gone |

They are separate so that a crash or the memory of one does not touch the others, and so that several clients can share the
runs.

## The data folder

Everything the programs keep is in one folder, `UserPath` in the code and `folder` in the answer of `daemon.getInfo`. A package
has it beside the app ([Packages and updates](/delivery/packages#the-data)); `SLIDEFILLER_USER_PATH` names another one.

```
UserPath/                  — per-user, so other users of the machine cannot read or plant files in it (the shared OS
│                            temp folder is deliberately not used; beside a package it is made with mode 700 on Unix)
├── Settings/UserSettings.json   — SettingsFolder; the app keeps DesktopSettings.json and Draft.json there
├── Previews/                    — PreviewsFolder: the pictures of the renderers. The app empties it; the daemon never touches it
├── Runs/                        — RunsFolder
│   ├── Data.db                  — SQLite: Workflows / Jobs
│   ├── Cache/{run}/{hash(url)}  — IWorkspace.CacheRoot; ImageCache. Shared by the run's jobs, deleted when the run is
│   │                              over (`OnIdleAsync`); a paused run keeps it
│   └── Working/{run}/{template}/{workbook}/{worksheet}/ — IWorkspace.WorkingRoot; waiting slides and pictures and undo record of a worksheet
├── WebView/                     — the data of the web view, written by the app; none on macOS
├── icon.png                     — the icon of the notifications, written by the app; only on Windows
├── Logs/App/App.log             — the last failure of the desktop app's page, written by the app
├── Logs/System/                 — LogsFolder.SystemPath (the log of the daemon, one file per run)
└── Logs/Runs/{run}.log          — LogsFolder.RunsPath (one NDJSON file per run)
```

`{run}` is `Naming.FolderName(name)`. The single-instance lock is a file at
`{LocalApplicationData}/SlideFiller/{pipe name}.lock`, whatever `UserPath` is. Nothing is moved from the folders of
earlier builds (`Data/`, `Cache/`, `Logs/Workflows/`), and they are not deleted.

## Start of the daemon

`Program.Main` (`src/SlideFiller.Daemon/Program.cs`) picks the mode. `render` as the first argument goes to
[the slide renderer](/daemon/renderer) before anything below. Otherwise step 1 runs, and `ServerHost`
(`src/Hosts/SlideFiller.Hosts.Server`) does the rest:

1. `VelopackApp.Build().SetAutoApplyOnStartup(false).Run()` (install and update hooks, may exit the process). The daemon
   never applies a waiting update by itself; the app the user opens does.
2. Build the bootstrap configuration (`appsettings.json`, env vars). `serve` (or no command) runs the
   daemon; any other command exits with code 2.
3. Single-instance guard (`SingleInstanceLock`): one daemon **per pipe**, which is one per user by default. The lock is a
   file held open with `FileShare.None` (never deleted), at `{LocalApplicationData}/SlideFiller/{pipe name}.lock`. Its
   scope equals the pipe's, so it does not depend on `UserPath` or the login session, and the operating system frees it
   when the process dies. The pipe name comes from `--pipe <name>` on the command line (no other source; default
   `PipeName.Current`) and may hold only letters, digits, `_` and `-`; tests use it to run a real daemon beside the
   developer's own. A second daemon on the same pipe says that one is already running and exits with code 0.
4. `BootstrapSystemLogger`: Serilog with a file of NDJSON and a **stderr** console sink; sets static `Log.Logger`. The
   minimum level is `Logging:System:MinimumLevel` (`Information` by default). Everything after this runs inside the
   `try` that flushes the log, so what fails is written.
5. `SystemLogs.Prune` keeps the newest 20 files and the folders are made. `MigrateDatabase` applies
   the EF Core migrations to `Runs/Data.db` and reads every row. Only when SQLite calls the file damaged or no database
   (result codes 11 and 26) is it deleted, with its journals, and a new one made; a locked file, a
   missing permission or a failing migration ends the daemon and leaves the file.
6. `ServerHost` composes the container, and `DaemonHost.RunAsync` goes on: attach the log to the event relay → load settings →
   `Runtime.RecoverAsync()` → `Runtime.DeleteOrphans()` (the folders under `Runs/Cache` and `Runs/Working` and the logs in
   `Logs/Runs` of no stored run; skipped when a run could not be read) → listen on the pipe (logs `Ready on pipe X`) →
   start the `Updater` (looks for an update at start and every six hours when `autoUpdate` is on, and at once after a
   change of the update channel).

## Stop of the daemon

The daemon stops on SIGINT/SIGTERM, on `daemon.shutdown`, or when its standard input ends, unless it was started with
`--detached`. No system ends a child with its parent, but each closes the pipes of a process that is gone, so the app holds
the daemon's standard input and a crash of the app stops the daemon too (the renderers end the same way). Nobody being
connected does not stop it. The input is read on a background thread, from when the daemon serves. The reason is logged as
`Stopping: ...`. It disconnects the clients first, then `Runtime.ShutdownAsync()` **pauses** every run and
flushes the store, and it exits 0. A normal stop discards no work.

A client that hangs must not keep the daemon alive: once a session stops, the write under way gets one second and the
connection is closed under it. On Unix the last open pipe instance takes the clients waiting to be accepted with it, so
`DaemonServer` always opens the next instance before it serves a client.

After a shutdown request the old process may still hold the lock while it flushes, and a daemon started meanwhile exits 0.
A client that restarts the daemon waits for the old process to exit, or starts it again while it retries.
