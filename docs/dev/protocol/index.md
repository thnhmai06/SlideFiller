---
title: The protocol
---

These pages are for authors of a SlideFiller client in any language. A C# client can use `SlideFiller.Client`
(`DaemonClient`), which connects, sends every request and delivers every event. Reading the state again after a lost
connection is left to you.

The daemon is one background process per user. It owns the runs and the settings. Any number of clients can connect at
the same time, every client receives every event, and a client that disconnects does not affect a run.

## Pages

| Page | What it holds |
|---|---|
| [Make a presentation from your own program](/protocol/write-a-client) | A tutorial, in Python and in C#. Start here |
| [Connecting](/protocol/connection) | The pipe, how long the daemon runs, the frames, revisions and a lost connection |
| [Conventions and shared types](/protocol/types) | Field names, paths, the run tree, what each status means |
| [Runs](/protocol/requests/runs) | `run.*`: read, pause, resume, stop, delete, reorder |
| [Making presentations](/protocol/requests/generation) | `generation.*`: check and start |
| [Documents](/protocol/requests/documents) | `document.*`: worksheets, rows, placeholders, picture shapes |
| [Settings](/protocol/requests/settings) | `settings.*` |
| [Updates](/protocol/requests/updates) | `update.*` |
| [The daemon](/protocol/requests/daemon) | `daemon.*`: version, folder, shutdown |
| [Events](/protocol/events) | What the daemon tells every client |
| [Errors and problems](/protocol/problems) | Error codes and every problem with its data |
| [Log files](/protocol/log-files) | The files of the logs, line by line |
| [The slide renderer](/protocol/slide-renderer) | Pictures of slides, from another process |

This is the contract: a client can rely on it, and a change of it changes these pages in the same commit. How the daemon
works inside is not part of it.

## The ideas

**The daemon decides, a client shows.** Order, status, progress and counting happen in the daemon. A client sends what the
user did and draws what the daemon says. With two windows open, or after a crash, only one place knows the truth. When the
user drags a file up, the client sends "put this worksheet before that one". It does not send a list of new positions, because
its list may already be old. Searching and filtering stay in the client, since they change only what one window shows.

**Shared state arrives by event, a passing question gets an answer.** If several clients were open, would they all show
it? Then it arrives as an event, like a server-sent event. What one client wants for a moment, such as a preview, is a
request with an answer, like REST. Sending everything by event would force the daemon to remember what each client is
looking at. So the reply to a command only says whether it was accepted, and what changed arrives as events, also to the
client that asked.

**Whatever events keep up to date can also be read whole.** `run.list`, `settings.get` and `update.get` give the full
state. You use them at the first connection and after losing it, so there is one way to get the state and it is used every
day. The daemon sends no snapshot event at connection, which would be a second way to do the same thing.

**Who it is, where it stands and how urgent it is are three things.** A run, a template, a workbook and a worksheet are known
by their names, which never change. An address reads from the oldest ancestor down: `{run, template, workbook, worksheet,
row}`. `order` says how urgent it is, and the user changes it at any time. An index that also meant priority would change its
meaning when the user drags, and a command on its way would hit another worksheet.

A name is unique inside its parent only. The user names a run. A template is one slide that the run fills: it is named after
its file without the extension, or `{file} - slide {n}` when the run fills several slides of that file. A workbook is named
after its file without the extension, and a worksheet after its sheet. When one run holds two templates of one name, one
template two workbooks of one name, or one sheet twice, the later ones are `Bang diem (1)`, `DiemHK2 (1)` or `Lop10A (1)`.
The same worksheet may be under several templates of a run: each is a result of its own, with its own file, status, progress
and warnings. A slide can be in one mapping only. Names are told apart composed the same way (NFC) and ignoring case, in
events as in requests. The name of a run is also taken by any name that would give the same folder (`a?b` and `a*b`), and it
is free again only when a deleted run has stopped and its log and cache are gone.

**Order is priority.** The list the user sees is the queue. The worksheets at the top run.

**Data, not sentences.** An error or a log line is a type with data, and you write the sentence in your user's language.
Each one also carries `message`, one English sentence, for whoever reads the log in a text editor. Given `Workbook.Locked`
with a path, one client writes "DiemHK2.xlsx đang mở trong chương trình khác", another writes it in English, and neither
searches in text.

**The log file is the record.** The daemon writes the log of a run to a file and tells you where it is. You read the file
yourself. The state of each finished row comes from there, so no request pages through rows.
