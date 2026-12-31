# Architecture

What SlideFiller is made of, for whom it is built that way, and which ideas hold it together. The description is organized
after ISO/IEC/IEEE 42010: who has an interest in the system, what they need to know, and the view that answers it.

## The system and what is around it

```mermaid
flowchart TB
    U(["Office worker"]) --> A[Desktop app]
    C(["Author of a client"]) --> O[Own client]
    subgraph system["SlideFiller, on the computer of the user"]
        A <--> D[Daemon]
        A <--> R[Slide renderer]
    end
    O <--> D
    X[("Workbooks and<br>templates")] --> D
    X -- templates --> R
    D --> P[("Presentations")]
    W["Web servers,<br>Google Drive"] -- pictures --> D
    G["GitHub Releases"] -- updates --> D
```

One process, the **daemon** (`SlideFiller.Daemon serve`, the default command of the exe), owns the runs, the settings and the
database. Clients never call the core: they send requests over StreamJsonRpc on a per-user named pipe and receive events.
Every event goes to every client, so two windows see each other's work. Nothing runs on a server, and the only things
fetched from the network are linked pictures and updates.

## Who needs to know what

| Who | What they ask | Where it is answered |
|---|---|---|
| Contributor | Where does my code go, and what may it use? | [Modules and dependencies](modules.md) |
| Contributor | What happens to a run, step by step? | [Workflows](../daemon/workflows/README.md), [Slide generation](../daemon/generation/README.md) |
| Author of a client | What can I send, and what will I hear? | [The protocol](../protocol/README.md) |
| Maintainer | Which processes run, and what do they leave on the disk? | [Processes, start and stop](runtime.md) |
| Maintainer | How does a change reach the users? | [Continuous integration](../delivery/ci.md), [Packages and updates](../delivery/packages.md) |
| Everyone | What is trusted, and what is checked? | [Trust boundaries](trust-boundaries.md) |
| Everyone | Why is it like this, and what was tried before? | [Decisions](decisions.md) |

What the design has to give, and what gives it:

| Quality | What it means here | What gives it |
|---|---|---|
| No work is lost | A pause, a crash or a full disk keeps the slides that are saved | [Saving a presentation](../daemon/documents/saving.md), [Where a job goes on](../daemon/generation/resume.md) |
| Large runs | 50,000 slides in a presentation, 20,000 worksheets in a run | [Making the slides](../daemon/generation/slides.md#memory), [State](../desktop/state.md#large-runs) |
| The user sees the truth | Two windows, or a window opened late, show the same | [Revisions](../protocol/connection.md#revision-connecting-and-losing-the-connection) |
| The user goes on working | A run leaves half of the processor alone | [Pictures](../daemon/generation/pictures.md#pictures-ahead) |
| Files stay private | No cell text or password in a log | [Logs](../daemon/logs.md#no-cell-text-and-no-password-in-any-log) |

## The ideas

The ideas behind the contract (the daemon decides and a client shows, events for what is shared and requests for what one
client asks, data instead of sentences, the log file as the record) are explained in [the
protocol](../protocol/README.md#the-ideas). The ideas below are about the inside.

**A workflow knows nothing about the business.** The workflow module knows runs, jobs, order, status, progress and logs,
and no workbook, slide or picture, neither in names nor in logic. Another kind of work could use it unchanged. That files
are grouped by template and workbook is known to `Generation`, and the tree a client draws is put together at the wire.

**The protocol is a border.** What crosses the wire is defined for clients, in `Protocol`. Of the daemon only the hosts use
it, and `Hosts.Server` translates between the wire and the internal Mediator messages, so either side can change without the
other. Sharing the internal messages with clients was tried and rejected: renaming a record would have broken every client.

**There is one way to run a job.** A first run, a resume, a retry after a failure and a restart after a crash are the same
call. The job compares what was saved with what really exists and does what is missing. The workflow decides *when* a job
runs, and only the job knows *where it goes on*. A separate recovery path would be used rarely, so it would be the one
that breaks.

**The daemon wants the final input.** While the user fills in a form the daemon answers questions and remembers nothing.
It becomes responsible at `generation.run`, and stores the input it got there.

**The result is the working copy.** The daemon makes a presentation under its final name in the save folder, from the first
save on. Between two saves the new slides are in memory and their pictures in the working folder. A save is whole or it is
undone, so the file always opens and holds every slide that was saved. An older result stays until the first save.
