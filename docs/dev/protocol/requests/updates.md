---
title: Requests about updates
---

```ts
type UpdateState = {
  status: "Idle" | "Checking" | "UpToDate" | "Available" | "Downloading" | "RestartRequired" | "Failed",
  lastChecked: Time | null,
  release: { version: string, date: Time | null, size: number,
             added: string[], changed: string[], deprecated: string[],
             removed: string[], fixed: string[], security: string[] } | null,
  downloaded: number,                       // bytes
  error: Problem | null
}

update.get       {}  ->  { revision: number, update: UpdateState }
update.check     {}  ->  {}
update.download  {}  ->  {}
```

- `check` and `download` answer at once, and the result arrives as `update.changed`. Asking for what is already going on,
  or for a download when nothing is available, does nothing.
- With `autoUpdate` on, the daemon checks and downloads by itself. It never applies an update and never restarts anything.
- `channel` says which releases are offered: `Stable` only the finished ones, `Prerelease` these and the pre-releases of
  GitHub. Until a client sets it, it is that of the running version: `Prerelease` for one such as `2.0.0-beta.3`. A change is
  followed by a check at once, also with `autoUpdate` off. No older version is ever offered, so a pre-release that runs stays
  until a finished release is newer, and one already downloaded is still installed.
- The lists are the groups of [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), in the language of the release. A
  group the release does not have is an empty list. `date` is `null` when the notes have none.
- A copy that was not packaged, such as one started from the source, stays `Idle`.
- `RestartRequired` means that the update is downloaded and the next opening of the app has it. To restart, send
  `daemon.shutdown`, wait until the daemon has exited, close your app and open it again.
