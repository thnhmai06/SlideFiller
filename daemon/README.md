# The daemon

The program that does the work of SlideFiller: it checks a run, fills the slides, saves the presentations and keeps the
settings. It is written in C# on .NET 11 and has no window. The [desktop app](../clients/desktop/README.md) shows what
it says and sends what the user does, and so can a client of your own.

`SlideFiller.Daemon` has two modes:

| Command | What it does |
|---|---|
| `serve` | Runs in the background, one process per user, and talks to its clients through a local pipe. This is also what it does without a command |
| `render --file <pptx>` | Draws the slides of one presentation as PNG files for the previews. It reads its requests from stdin and is a separate process |

## Commands

Set `GITHUB_USERNAME` and `GITHUB_TOKEN` before the first restore, because the OpenCV packages are on GitHub Packages.
[Build and run](../docs/dev/getting-started/build-and-run.md#the-login-for-github-packages) explains the token and the optional Syncfusion key.

Run these in this folder:

| Command | What it does |
|---|---|
| `dotnet build SlideFiller.slnx` | Builds everything |
| `dotnet test SlideFiller.slnx` | Runs all tests. Pass the `.csproj` of a test project to run only that one |
| `dotnet run --project src/SlideFiller.Daemon/SlideFiller.Daemon.csproj -- serve` | Runs the daemon until Ctrl+C |

To keep your own runs and settings out of it, set `SLIDEFILLER_USER_PATH` to an empty folder and add `--pipe my_test` to
the last command.

## Where things are

| Path | What it holds |
|---|---|
| `src/SlideFiller.Daemon` | The program. It picks the mode and hands over to a host |
| `src/Hosts` | One project for each mode: `Server` for `serve`, `Renderer` for `render` |
| `src/Domain` | The business rules, without files or network |
| `src/Application` | The queue, the jobs and the services that use those rules |
| `src/Infrastructure` | The code around other libraries: Open XML, NetVips, OpenCV, SQLite and others |
| `src/SlideFiller.Protocol` | Every message that crosses the pipe |
| `src/SlideFiller.Client` | A client in C#, for programs of your own |
| `src/SlideFiller.Shared` | Small types that all of them use |
| `tests` | A test project for each project with logic, and `fixtures` with the data they share |
| `../tools/ApplyCopyright` | Puts the copyright header into the source files of the repository |

`Domain`, `Application` and `Infrastructure` are divided into the same modules, such as `Generation`, `Documents` and
`Images`. References only point inward, toward `Domain`, and `SlideFiller.Architecture.Tests` fails when one does not.

## Read more

- [Make a presentation from your own program](../docs/dev/protocol/write-a-client.md) is the place to start for a client.
  [The protocol](../docs/dev/protocol/README.md) lists every message, event and problem.
- [Architecture](../docs/dev/architecture/README.md) explains the ideas behind the code. The other pages of the
  [developer documentation](../docs/dev/README.md) go through it area by area.
