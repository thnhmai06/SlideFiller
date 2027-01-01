---
title: Settings and updates
---

How the daemon keeps its settings, and how it finds and downloads a new version. The messages are in
[Settings](/protocol/requests/settings) and [Updates](/protocol/requests/updates).

## Settings

`Setting` in `Domain.Settings` holds every setting with its default and its range. `SettingManager` keeps the current one and
writes it to `Settings/UserSettings.json`. The app's own preferences are not here: they are in
[a file of the app](/desktop/window#what-is-stored).

A change is a `SettingPatch`, which holds only the fields that change, so two clients that change different settings do not
undo each other's work. Changes are made one at a time: the patch is applied and checked, the file is written beside its name
and moved, and only then does the new setting count and `SettingsChanged` go out. A patch that changes nothing writes nothing.

| The file | What the daemon does |
|---|---|
| Is missing | Makes one with the defaults |
| Cannot be read, for example without the permission | Uses the defaults and leaves the file alone. Before the next change it tries to read it again, and refuses the change while it cannot |
| Is not valid JSON | Replaces it with the defaults |

A new limit of worksheets at a time counts at once ([A new limit](/daemon/workflows/statuses#a-new-limit)), and so does a new speed
limit. The [slide renderer](/daemon/renderer#settings-and-license) reads the same file once and never writes it.

## Updates

`Updater` in `Application.Updates` works for a packaged copy only. For a build that Velopack did not package `update.*`
always says `Idle`.

```mermaid
stateDiagram-v2
    [*] --> Idle
    [*] --> RestartRequired: a downloaded release waits
    Idle --> Checking: at start, every 6 hours, or asked for
    Checking --> UpToDate
    Checking --> Available: a newer release
    Available --> Downloading: automatic, or asked for
    Checking --> RestartRequired: a downloaded release waits
    Downloading --> RestartRequired
    Checking --> Failed
    Downloading --> Failed
    UpToDate --> Checking
    Available --> Checking
    RestartRequired --> Checking
    Failed --> Checking
    Failed --> Downloading: a download that failed
```

- The checks at start and every six hours happen only while `autoUpdate` is on.
- A change of the update channel starts a check at once, after the work under way. A download goes on its own only when
  updates are automatic and the channel is still the one that was checked.
- Only one check or download runs at a time.
- When a check fails while a downloaded release waits, the state goes back to `RestartRequired` and carries the error.

The daemon never installs. The app does, when it starts and no daemon runs, as
[Packages and updates](/delivery/packages#updating) explains. `VelopackSource` in `Infrastructure.Updates` asks GitHub for
the releases.
