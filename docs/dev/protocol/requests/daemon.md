---
title: Requests about the daemon
---

```ts
daemon.getInfo   {}  ->  { version: string, releasedAt: Time, logPath: string, folder: string }
daemon.shutdown  {}  ->  {}
```

`version` is the version number alone. `logPath` is the log file of the current run of the daemon, and `folder` is the
SlideFiller folder of the user, which holds everything the daemon stores.

At start a damaged database is deleted and a new one is made, so `run.list` is empty. The logs and unfinished work of its
runs go too, and finished presentations stay. A stored run that
cannot be read is left out of `run.list`, and a new run of its name replaces it. Both are lines of the daemon's log.

`daemon.shutdown` pauses the runs, saves and exits. The pipe
may close before the answer arrives, which counts as success. Paused runs are still there at the next start, and none
resumes by itself.
