---
title: Developer documentation
---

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
[documentation for users](https://thnhmai06.github.io/SlideFiller/docs/). The source of these pages is the folder
[docs/dev](https://github.com/thnhmai06/SlideFiller/tree/main/docs/dev) of the repository.

## Where to start

| You want to | Read |
|---|---|
| Send a first change | [Build and run](/getting-started/build-and-run), then [Pull requests](/contributing/pull-requests) |
| Understand how it is built | [Architecture](/architecture) |
| Write your own client | [Make a presentation from your own program](/protocol/write-a-client) |
| Add a message, a problem, a setting or a table column | [Common changes](/contributing/common-changes) |
| Publish a version | [Releasing a version](/delivery/releasing) |
| Know if a limit is a bug | [Known gaps](/known-gaps) |
