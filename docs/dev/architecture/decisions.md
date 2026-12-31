# Decisions

The decisions that shape the code, each with its reason in one line. The page behind the link has the whole story. When you
change one, change its page and its line here in the same commit.

## The system

| Decision | Why | Page |
|---|---|---|
| A daemon and clients, not one program | Work goes on without a window, several clients share the runs, and the truth is in one place | [Architecture](README.md#the-ideas) |
| Named pipe, JSON-RPC | Only the user can connect, no port is open, and any language can speak it | [Connecting](../protocol/connection.md) |
| Types of their own on the wire | Sharing the internal messages was tried: renaming a record broke every client | [Architecture](README.md#the-ideas) |
| Data instead of sentences | Each client writes in the language of its user | [The protocol](../protocol/README.md#the-ideas) |
| Names instead of ids | A user, a log and a client say the same thing | [Workflows](../daemon/workflows/README.md#names) |
| The slide renderer is a process of its own | Syncfusion holds much memory, and the daemon must not | [The slide renderer](../daemon/renderer.md) |

## Runs and files

| Decision | Why | Page |
|---|---|---|
| One way to run a job | A path for recovery alone would be used rarely, and would be the one that breaks | [Architecture](README.md#the-ideas) |
| The list the user sees is the queue | A separate priority would be a second order to explain | [The queue](../daemon/workflows/queue.md) |
| Going on from a position, not from content | Guessing what an edit meant is worse than a rule of one sentence | [Where a job goes on](../daemon/generation/resume.md#files-that-changed) |
| The slides in the file count, not the stored number | The file is what the user has | [Where a job goes on](../daemon/generation/resume.md) |
| A save appends and never reads the slides already saved | 50,000 slides fit in one file | [Saving a presentation](../daemon/documents/saving.md) |
| The daemon writes the zip itself | `ZipArchive` holds in memory what it adds | [Saving a presentation](../daemon/documents/saving.md#the-zip-file) |
| Shared files are counted, not kept by a timer | A file is free as soon as nobody uses it | [Documents](../daemon/documents/README.md#one-copy-of-each-open-file) |
| EF Core, no SQL | Queries and migrations are checked by the compiler and by one tool | [The database](../daemon/database.md) |

## Pictures

| Decision | Why | Page |
|---|---|---|
| A picture is cut, never resized | It keeps the quality the user gave it | [Images](../daemon/images.md#a-picture-keeps-its-own-resolution) |
| The file itself goes into the slide when it can | No second loss of quality, and half the time | [Images](../daemon/images.md#what-goes-into-the-slide) |
| A lost network is waited for | A picture is not lost because the Wi-Fi dropped | [Downloads and the network](../daemon/generation/network.md#a-lost-network) |

## The app and its delivery

| Decision | Why | Page |
|---|---|---|
| Rust does only what a web page cannot | What has a meaning can be tested without a window | [The desktop app](../desktop/README.md) |
| The app holds no truth of its own | Nothing has to be guessed or put right | [State](../desktop/state.md) |
| Portable packages, the data beside them | Nothing to install, and the whole of it can move to another computer | [Packages and updates](../delivery/packages.md) |
| The version comes from the title of the release | No commit raises a version | [Releasing a version](../delivery/releasing.md) |

## Given up

These were in the code once. Do not bring them back without a new reason: WorkflowCore and Elsa, the graph of nodes and edges
in a recipe, DbUp and Dapper, the library of saved recipes with its `*.recipe` packages, dependencies and conditions between
jobs, workflows inside workflows, and logs as text.
