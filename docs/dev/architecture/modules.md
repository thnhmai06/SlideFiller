---
title: Modules and dependencies
---

How the code of the daemon is divided, and which part may use which.

The code is a modular monolith in four rings, with one project per ring and module, named `SlideFiller.{Ring}.{Module}`.
References point inward only.

```mermaid
flowchart TB
    E["SlideFiller.Daemon (the exe)"] --> HS["Hosts.Server"]
    E --> HR["Hosts.Renderer"]
    HS --> I["Infrastructure"]
    HR --> IR["Infrastructure.Renderer,<br>Infrastructure.Settings"]
    I --> A["Application"]
    IR --> A
    A --> D["Domain"]
    D --> S["Shared"]
    HS --> P["Protocol"]
    HR --> P
    C["SlideFiller.Client"] --> P
    P --> D
```

## What each ring holds

- **Domain is the business: what exists even when the system is not running.** Models with their state and the pure
  rules derived from that state (`Statuses.Combine`, `Queue.Placed`, `CanPause`). No lock, no async member, no hook, no
  runtime flag. A model a technology must implement declares its operations as synchronous `abstract` members
  (`Presentation.Save()`), with no body.
- **Application is the runtime: what exists only while the system runs.** Live objects that wrap a Domain model (same
  name, another namespace, exposed as `Model`) and add run state and hooks; services (`Runtime`, `Checker`, `Updater`);
  ports; messages, handlers and views.
- **Infrastructure only implements Application ports that depend on a third-party library** (EF Core, Open XML SDK,
  NetVips, Serilog, Velopack, System.Text.Json). A service that needs no such library stays in Application.
- **A host is a way into the program.** `Hosts.Server` is `serve` and `Hosts.Renderer` is `render`. A host composes the
  container and translates, and holds no rules. No host knows the other.

`SlideFiller.Protocol` holds the types that cross the pipe, and `SlideFiller.Client` is a client in C#. `SlideFiller.Shared`
holds what every ring needs: names, hashes, geometry, `Problem` and `Result`.

## Modules

| Module | What it is about | Libraries in Infrastructure | Page |
|---|---|---|---|
| Workflows | Runs, jobs, the queue | EF Core with SQLite | [Workflows](/daemon/workflows) |
| Generation | Making presentations | `Microsoft.Extensions.Http` | [Slide generation](/daemon/generation) |
| Documents | Workbooks and presentations | Open XML SDK, ExcelDataReader, ExcelNumberFormat, Stubble | [Documents](/daemon/documents) |
| Images | Reading, cropping, finding faces | NetVips, OpenCvSharp, Magick.NET | [Images](/daemon/images) |
| Cloud | Downloads and links for sharing | none | [Downloads and the network](/daemon/generation/network) |
| Settings | The settings of the daemon | none | [Settings and updates](/daemon/settings-and-updates) |
| Updates | New versions | Velopack | [Settings and updates](/daemon/settings-and-updates) |
| Logging | The log of a run | Serilog | [Logs](/daemon/logs) |
| Storage | Files, and where the data folder is | `Microsoft.Data.Sqlite` | [Processes, start and stop](/architecture/runtime#the-data-folder) |
| Renderer | Pictures of slides | Syncfusion, SkiaSharp | [The slide renderer](/daemon/renderer) |

Logging and Storage have no Domain project, and Renderer has none either: they are about running, not about the business.

In Application a module may use others, inside its ring:

```mermaid
flowchart LR
    Generation --> Workflows
    Generation --> Documents
    Generation --> Images
    Generation --> Cloud
    Generation --> Settings
    Generation --> Logging
    Generation --> Storage
    Updates --> Settings
    Updates --> Workflows
    Renderer --> Settings
    Settings --> Workflows
    Workflows --> Logging
    Workflows --> Storage
    Documents --> Storage
    Cloud --> Storage
```

`Generation` is the only module that joins the queue with the documents. The Infrastructure projects of two modules never
use each other, except for the helpers `Infrastructure.Persistence` and `Infrastructure.Storage`.

## The rules are tested

`SlideFiller.Architecture.Tests` reads the project files and the built assemblies, and fails when a reference points the
wrong way, when a workflow project knows documents, images or generation, when a project other than the renderer's uses
Syncfusion or SkiaSharp, and when the Domain holds a task or a lock. The whole list is in
[AGENTS.md](https://github.com/thnhmai06/SlideFiller/blob/main/AGENTS.md#dependency-rules-enforced-by-slidefillerarchitecturetests).

Every `ProjectReference` carries `PrivateAssets="all"`, so packages do not flow to whoever references a project. Each project
names the packages it uses, and a test project does so too.

## How it is put together

Each module has a `Registration.cs` that registers what the module implements. `Composition` in `Hosts.Server` calls them all;
the renderer has a small container of its own. Mediator is source generated and resolves every handler at start, so a handler
whose port is not registered breaks the start and not a request later. `SlideFiller.Daemon.Tests` builds the real container
to find that.
