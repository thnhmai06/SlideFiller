# Test and debug

Which test covers what, how to run it, and where to look when something goes wrong.

## Tests of the daemon

Run them in `daemon/`:

```bash
dotnet test SlideFiller.slnx
dotnet test tests/Application/SlideFiller.Application.Generation.Tests/SlideFiller.Application.Generation.Tests.csproj
```

There is a test project for each project with logic, in the same place under `tests/` as the source under `src/`.

| Tests | What they check |
|---|---|
| `Unit/` in a project | Rules and policies, with fake ports |
| `SlideFiller.Infrastructure.Workflows.Tests/Integration` | Whole runs with real files: pause, stop, resume, changed sources, crashes |
| `SlideFiller.Daemon.Tests` | The composed container, a daemon in the test process with two clients, the real daemon process, and the examples of [the tutorial for clients](../protocol/write-a-client.md) |
| `SlideFiller.Protocol.Tests` | The JSON of every message against `fixtures/protocol`. A red test here means that the contract changed |
| `SlideFiller.Architecture.Tests` | Which project may reference which, and that the Domain holds no locks and no tasks |

`tests/fixtures` holds what they share. `golden/` pins the shapes of stored data and `protocol/` those of the messages, so
change a file there only when you mean to change the shape. Some image tests need sample photos with faces, which are
downloaded, and are skipped when they are missing.

## Tests of the app

Run them in `clients/desktop/`:

| Command | What it checks |
|---|---|
| `bun run typecheck`, `bun run lint` | Types and style |
| `bun run test:unit` | The logic, without a page |
| `bun run test:stories` | The components in a browser, with their accessibility |
| `bun run test:e2e` | The page against a real daemon. Set `SLIDEFILLER_DAEMON` to the program you built |
| `cargo test` in `src-tauri` | The Rust side |

In the e2e tests a browser shows the page, and `e2e/platform.ts` stands in for Tauri. The tray, the taskbar and the
notifications are tried by hand.

## Tests of the website

`bun run test` in `web/` checks both languages of the documentation for users against each other and against the app, and that
the links of these pages and of the wiki resolve. See [The website](../delivery/website.md).

## Write a test

- The name is `[Method]_[Scenario]_[ExpectedResult]`, such as `Pause_BlocksAtNextCheckpoint_ButNotMidStep`, and an XML
  `<summary>` says what is checked.
- Check behaviour a caller can see. A test that has to change when the behaviour stays the same tests the implementation.
- `WorksheetJob` is tested with real files only. A stub in its place would pass while a real presentation breaks.
- Never wait for a guessed time: it fails on a faster or a slower machine. Stop at an event
  (`WorkflowTestHarness.PauseAfter(slide)`), or wait for a condition that is certain to come.
- A new parameter of a constructor has to be registered in the containers that tests build by hand (`WorkflowTestHarness`,
  `DaemonHarness`). The compiler does not notice a missing one.

When a test is red only in CI, widen the gap you suspect with a temporary `Thread.Sleep` in the code until it is red on your
machine. Then fix the cause and take the sleep out.

## Find a fault

| What you see | Where to look |
|---|---|
| A run or a worksheet failed | Its log, `Logs/Runs/{run}.log` in [the data folder](../architecture/runtime.md#the-data-folder). Every line is JSON, described in [Log files](../protocol/log-files.md) |
| The daemon does not start or ends | The newest file in `Logs/System/`, or stderr when you started it yourself |
| `Daemon.Failed` in the app | An exception nobody foresaw. The log of the daemon has its stack |
| No previews | Run `render --file <path.pptx>` yourself, write `{"type":"need","slides":[1],"first":true}` and read the answer |
| The app shows another state than the daemon | Compare with `run.list`. The [last example of the tutorial](../protocol/write-a-client.md#follow-every-event) prints every event |

The daemon's own log starts at `Information`. The setting `Logging:System:MinimumLevel` changes it, from the environment as
`Logging__System__MinimumLevel=Debug`.

To debug the daemon, start `serve` in your IDE with a pipe and a data folder of its own, and give the app the same
`SLIDEFILLER_PIPE` and `SLIDEFILLER_USER_PATH`. The app connects to a daemon that runs already and starts none.
Quitting the app stops that daemon too.
