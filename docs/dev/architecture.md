# Architecture

SlideFiller fills PowerPoint templates with the rows of Excel workbooks. One process, the **daemon** (`SlideFiller.Daemon serve`,
the default command of the exe), owns the runs, the settings and the database. Clients never call the core: they send
requests over StreamJsonRpc on a per-user named pipe and receive events. Every event goes to every client, so two windows
see each other's work.

The ideas behind the contract (the daemon decides and a client shows, events for what is shared and requests for what one
client asks, data instead of sentences, the log file as the record) are explained in [PROTOCOL.md](../../daemon/PROTOCOL.md#the-ideas). The ideas below are
about the inside.

**A workflow knows nothing about the business.** The workflow module knows runs, jobs, order, status, progress and logs,
and no workbook, slide or picture, neither in names nor in logic. Another kind of work could use it unchanged. That files
are grouped by template and workbook is known to `Generation`, and the tree a client draws is put together at the wire.

**The protocol is a border.** What crosses the wire is defined for clients, in `Protocol`, and only `Hosts.Server` uses it. It
translates between the wire and the internal Mediator messages, so either side can change without the other. Sharing the
internal messages with clients was tried and rejected: renaming a record would have broken every client.

**There is one way to run a job.** A first run, a resume, a retry after a failure and a restart after a crash are the same
call. The job compares what was saved with what really exists and does what is missing. The workflow decides *when* a job
runs, and only the job knows *where it goes on*. A separate recovery path would be used rarely, so it would be the one
that breaks.

**The daemon wants the final input.** While the user fills in a form the daemon answers questions and remembers nothing.
It becomes responsible at `generation.run`, and stores the input it got there.

**The result is the working copy.** The daemon makes a presentation under its final name in the save folder, from the first
save on. Between two saves the new slides are in memory and their pictures in the working folder. A save is whole or it is
undone, so the file always opens and holds every slide that was saved. An older result stays until the first save.

## What each ring holds

The code is a modular monolith with one project per ring and module. Which project may use which is written in
[AGENTS.md](../../AGENTS.md#dependency-rules-enforced-by-slidefillerarchitecturetests) and checked by tests.

- **Domain is the business: what exists even when the system is not running.** Models with their state and the pure
  rules derived from that state (`Statuses.Combine`, `Queue.Placed`, `CanPause`). No lock, no async member, no hook, no
  runtime flag. A model a technology must implement declares its operations as synchronous `abstract` members
  (`Presentation.Save()`), with no body.
- **Application is the runtime: what exists only while the system runs.** Live objects that wrap a Domain model (same
  name, another namespace, exposed as `Model`) and add run state and hooks; services (`Runtime`, `Checker`, `Updater`);
  ports; messages, handlers and views.
- **Infrastructure only implements Application ports that depend on a third-party library** (EF Core, Open XML SDK,
  NetVips, Serilog, Velopack, System.Text.Json). A service that needs no such library stays in Application.

## Problems

An expected failure is a **`Problem`**: a record in the module it belongs to (`WorkbookProblem.Locked`,
`PictureProblem.DownloadFailed`) with data and an English `Message`. A method that can fail this way returns
`Result<T>` or a `Problem?`; an exception is for what nobody foresaw. A handler that has to refuse a request calls
`Require()`, which throws `ProblemException`, and the session turns it into an error with the problem as data. An unknown
exception becomes `UnexpectedProblem` (`Daemon.Failed`).

The daemon holds no text for users and no translations. Nothing may depend on the wording of `Message`. A new problem needs
a name in `ProblemNames` (wire) and in `ProblemJsonConverter` (stored error); tests fail when one is missing.

## Startup / shutdown sequence

`Program.Main` (`src/SlideFiller.Daemon/Program.cs`) picks the mode. `render` as the first argument goes to
[the slide renderer](#the-slide-renderer) before anything below. Otherwise step 1 runs, and `ServerHost`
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
6. `DaemonHost.RunAsync`: compose the container → attach the log to the event relay → load settings →
   `Runtime.RecoverAsync()` → `Runtime.DeleteOrphans()` (the folders under `Runs/Cache` and `Runs/Working` and the logs in
   `Logs/Runs` of no stored run; skipped when a run could not be read) → listen on the pipe (logs `Ready on pipe X`) →
   start the `Updater` (looks for an update at start and every six hours when `autoUpdate` is on, and at once after a
   change of the update channel).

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

## The slide renderer

`SlideFiller.Daemon render --file <pptx>` draws the slides of one presentation for the app, as PNG files. It is another
process of the same exe, because Syncfusion holds much memory and the daemon must not. It takes no lock and has no log
file, database or pipe: it reads lines from stdin and writes lines to stdout
([PROTOCOL.md](../../daemon/PROTOCOL.md#the-slide-renderer)), and logs on stderr. Any number of them run at once, also of
one file, beside the daemon.

| Project | What it does |
|---|---|
| `Hosts.Renderer` | The way in: arguments, container, stdin, stdout. No rule of its own |
| `Application.Renderer` | `SlideQueue`: what to draw next, priority, cancellation, the collection when idle |
| `Infrastructure.Renderer` | Syncfusion, the open presentations, fonts, the pictures on the disk. The only project with Syncfusion and SkiaSharp |

**Queue.** A slide with a stored picture is answered without opening the file. Each waiting slide has its own
cancellation token, which `drop` cancels; a slide being drawn is finished. Up to `preview.maxConcurrentPreviews` slides
are drawn at once, each on its own open presentation, and another one is opened only when a slide is left without.
After something was drawn, one full compacting collection runs once the queue has been quiet for thirty seconds: nothing
waits, nothing is drawn and nothing was asked for.

**One presentation, one thread.** A Syncfusion presentation can only be drawn on the thread that opened it; on another
one the layout throws `NullReferenceException`. `OwnThread` gives each open presentation its thread.

**One version.** The file is read once, whole, when the first picture is missing, and every open presentation is made
from those bytes. The pictures are filed under
`Previews/{hash of the path}/{last write time}-{hash of the fallback font}/{slide}.png` of the version that was read. A
file saved during the reading is read again. Before the file is read, the folder of its current version is looked in. A
picture is written beside its name and moved. The renderer never deletes another folder; **the app empties `Previews`**
when it starts, and the daemon never touches it.

**End.** `close` or the end of stdin cancels what waits and ends the process without waiting for a slide being drawn.
`SfSlideRenderer.Dispose` waits only for a picture that is being written, and none is written afterwards. An exception nobody foresaw, such as running out of memory, ends the answers: the process ends with
a non-zero code and the error on stderr, so the app never waits for a picture that will not come.

**Settings** are read once, from `UserSettings.json`, and never written: a missing or broken file gives the defaults.

**License.** The build puts the Syncfusion key (`SYNCFUSION_LICENSE_KEY`) into `Infrastructure.Renderer`, obfuscated in a
Release build. Without a key the pictures carry a trial watermark. Syncfusion is not compiled ReadyToRun, to keep the
package small.
