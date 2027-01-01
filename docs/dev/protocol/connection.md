---
title: Connecting
---

The daemon listens on a named pipe called `SlideFiller-{hash}`, where `{hash}` is the first 16 characters of the
lowercase hexadecimal SHA-256 of the operating system user name in UTF-8. The hash keeps different user names apart and
the socket path short.

| System | Address |
|---|---|
| Windows | `\\.\pipe\SlideFiller-{hash}` |
| Linux, macOS | Unix socket `CoreFxPipe_SlideFiller-{hash}` in the temp folder: `$TMPDIR` when set, else `/tmp` |

On Windows the pipe can be missing or busy for a moment while the daemon accepts another client, so repeat a failed
attempt for a few seconds before you conclude that nothing listens.

Only the same user may connect. `SlideFiller.Daemon serve --pipe <name>` makes the daemon listen on another name, which is
useful for tests. Set `SLIDEFILLER_USER_PATH` to another folder as well, or both daemons share one database. The packaged app
sets that variable to the data folder beside it. A client that starts the daemon of a package itself does the same, or the
daemon uses the local application data folder.

If nothing listens, start the daemon and try again every few hundred milliseconds. A daemon that finds
another one running exits with code 0, so starting it twice is harmless. After `daemon.shutdown` the old process may
still be saving its work when the new one starts, and the new one then exits. A client that restarts the daemon waits for
the old process to exit, or starts the daemon again while it retries.

## How long it runs

`serve` follows whoever started it: when its standard input ends, it stops as `daemon.shutdown` does, so it pauses the runs
and saves them. What is written to it is ignored. A client that starts the daemon this way keeps the other end of the pipe
open as long as it lives, writes nothing to it and passes it to no other process. The system closes it when the client is
gone, also after a crash. An input that has ended already, such as `/dev/null`, `NUL` or none at all, stops the daemon as
soon as it serves. In a terminal it ends with Ctrl+D, or Ctrl+Z and Enter on Windows.

`serve --detached` ignores standard input. It runs until `daemon.shutdown`, Ctrl+C, SIGTERM or it is killed. Start it this
way to run it in the background without holding a pipe. The daemon never stops because nobody is connected.

## Frames

Each message is a 4-byte big-endian length followed by that many bytes of UTF-8 JSON. The JSON is JSON-RPC 2.0 with
positional parameters.

A request calls the method `send` with the message name and its body. The body is an object, `{}` when the message has no
fields:

```json
{"jsonrpc":"2.0","id":1,"method":"send","params":["run.pause",{"runs":["Diem HK2"]}]}
```

The answer carries the same `id` and either `result` or `error`. Answers may arrive in another order than the requests.

An event is a notification without `id`. It can arrive at any moment, also between a request and its answer:

```json
{"jsonrpc":"2.0","method":"event","params":["run.deleted",{"revision":12,"run":"Diem HK2","timestamp":"2026-12-17T17:55:23.16+00:00"}]}
```

A broken frame ends the connection. So does falling 100,000 events behind: read all the time, also while you wait for an
answer.

## Revision, connecting and losing the connection

`revision` grows with every change. The runs (with workbooks and worksheets), the settings and the update state each have their
own, and each starts over when the daemon starts. A state read with revision *n* holds every change up to *n* and none
after it, and events arrive in the order of their revisions.

When you connect, for the first time or again:

1. Start reading and keep the events you get.
2. Ask `run.list`, `settings.get`, `update.get` and `daemon.getInfo`.
3. Draw from the answers, apply the kept events whose `revision` is larger, and drop the others.
4. Read again the log files you have open.
5. Repeat the check you are showing.
6. Never send again a command whose answer you did not get.

```mermaid
sequenceDiagram
    participant C as Client
    participant D as Daemon
    C->>D: connect
    D-->>C: event, revision 41 (kept)
    C->>D: run.list
    D-->>C: event, revision 42 (kept)
    D->>C: the whole tree, revision 42
    Note over C: draws the tree, drops 41 and 42
    D-->>C: event, revision 43
    Note over C: applies 43
```
