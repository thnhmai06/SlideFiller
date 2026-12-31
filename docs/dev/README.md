# Developer documentation

SlideFiller fills PowerPoint templates with the rows of Excel workbooks. It is two programs. The **daemon** (.NET, in
`daemon/`) owns the runs, the settings and the database and makes the presentations. The **desktop app** (Tauri and React, in
`clients/desktop/`) is one client of it. They talk over a named pipe on the same computer.

```mermaid
flowchart LR
    U[User] --> A["Desktop app<br>clients/desktop"]
    A <-->|"requests and events<br>named pipe"| D["Daemon<br>daemon/"]
    O[Your client] <--> D
    D --> F["Presentations<br>in the save folder"]
    D --> S["Data folder<br>runs, settings, logs"]
```

These pages are for people who change SlideFiller, write a client for it or release it. How to use the app is told in the
[documentation for users](https://thnhmai06.github.io/SlideFiller/docs/). You can read these pages here or, with a search and
a chat beside them, on [DeepWiki](https://deepwiki.com/thnhmai06/SlideFiller), which is made from them and the code. When the
two differ, the pages here are right.

## Where to start

| You want to | Read |
|---|---|
| Send a first change | [Build and run](getting-started/build-and-run.md), then [Pull requests](contributing/pull-requests.md) |
| Understand how it is built | [Architecture](architecture/README.md) |
| Write your own client | [Make a presentation from your own program](protocol/write-a-client.md) |
| Add a message, a problem, a setting or a table column | [Common changes](contributing/common-changes.md) |
| Publish a version | [Releasing a version](delivery/releasing.md) |
| Know if a limit is a bug | [Known gaps](known-gaps.md) |

## All pages

- **Getting started**
  - [Build and run](getting-started/build-and-run.md)
  - [Test and debug](getting-started/test-and-debug.md)
- **[Architecture](architecture/README.md)**
  - [Modules and dependencies](architecture/modules.md)
  - [Processes, start and stop](architecture/runtime.md)
  - [Problems](architecture/problems.md)
  - [Trust boundaries](architecture/trust-boundaries.md)
  - [Decisions](architecture/decisions.md)
- **The daemon**
  - [Workflows](daemon/workflows/README.md): [the queue](daemon/workflows/queue.md),
    [statuses and commands](daemon/workflows/statuses.md)
  - [Slide generation](daemon/generation/README.md): [the check](daemon/generation/check.md),
    [where a job goes on](daemon/generation/resume.md), [making the slides](daemon/generation/slides.md),
    [texts](daemon/generation/texts.md), [pictures](daemon/generation/pictures.md),
    [downloads and the network](daemon/generation/network.md), [log lines and warnings](daemon/generation/warnings.md)
  - [Documents](daemon/documents/README.md): [templates and slides](daemon/documents/templates.md),
    [saving a presentation](daemon/documents/saving.md)
  - [Images](daemon/images.md)
  - [The server](daemon/server.md)
  - [The slide renderer](daemon/renderer.md)
  - [Settings and updates](daemon/settings-and-updates.md)
  - [The database](daemon/database.md)
  - [Logs](daemon/logs.md)
- **[The protocol](protocol/README.md)**, the contract with every client
  - [Make a presentation from your own program](protocol/write-a-client.md)
  - [Connecting](protocol/connection.md)
  - [Conventions and shared types](protocol/types.md)
  - Requests: [runs](protocol/requests/runs.md), [making presentations](protocol/requests/generation.md),
    [documents](protocol/requests/documents.md), [settings](protocol/requests/settings.md),
    [updates](protocol/requests/updates.md), [the daemon](protocol/requests/daemon.md)
  - [Events](protocol/events.md)
  - [Errors and problems](protocol/problems.md)
  - [Log files](protocol/log-files.md)
  - [The slide renderer](protocol/slide-renderer.md)
- **[The desktop app](desktop/README.md)**
  - [State](desktop/state.md)
  - [New](desktop/new.md)
  - [Slide previews](desktop/previews.md)
  - [Progress and Results](desktop/runs.md)
  - [Texts and look](desktop/texts-and-look.md)
  - [Window, quitting and stored data](desktop/window.md)
- **Delivery**
  - [Continuous integration](delivery/ci.md)
  - [Packages and updates](delivery/packages.md)
  - [Releasing a version](delivery/releasing.md)
  - [The website](delivery/website.md)
- **Contributing**
  - [Pull requests](contributing/pull-requests.md)
  - [Common changes](contributing/common-changes.md)
  - [Code conventions](contributing/conventions.md)
  - [Writing documentation](contributing/writing-documentation.md)
- **[Known gaps](known-gaps.md)**
