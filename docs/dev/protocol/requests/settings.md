---
title: Requests about the settings
---

```ts
type Settings = {
  performance: { maxConcurrentWorksheets: number },
  network: {
    proxy: { useProxy: boolean, proxyAddress: string, domain: string, username: string, password: string },
    retry: { maxRetries: number, timeout: number, maxRetryDelay: number },     // seconds
    maxDownloadBytes: number, maxBytesPerSecond: number                        // 0: unlimited
  },
  preview: { fallbackFont: string, maxConcurrentPreviews: number },            // "Arial", 2
  update: { autoUpdate: boolean, channel: "Stable" | "Prerelease" }            // true by default; see Updates
}

settings.get          {}                 ->  { revision: number, settings: Settings }
settings.getDefaults  {}                 ->  Settings
settings.update       Partial<Settings>  ->  {}
```

- `settings.update` takes only what changed, on every level. `{"performance": {"maxConcurrentWorksheets": 3}}` leaves the rest
  as it is, so two clients that edit different fields do not undo each other's work.
- Values out of range are refused with `Settings.OutOfRange`, which names every bad field by its path
  (`"performance.maxConcurrentWorksheets"`), and nothing is stored. `maxConcurrentWorksheets`, `maxConcurrentPreviews`
  and `timeout` are at least 1, all other numbers at least 0. An unknown field gives `Protocol.InvalidBody`.
- `preview` is for [the slide renderer](/protocol/slide-renderer), which reads it when it starts. A blank `fallbackFont` counts
  as `"Arial"`.
- To restore the defaults, send what `settings.getDefaults` answers to `settings.update`.
- A settings file that cannot be read is left as it is: the daemon runs on the defaults, and `settings.update` answers
  `Daemon.Failed` until the file can be read again. A file that is not valid JSON is replaced by the defaults.
- `settings.changed` and `settings.get` carry the proxy password. The pipe is open only to the same user.
