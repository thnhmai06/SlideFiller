---
title: Build and run
---

From a clone to the app running with your changes.

## What you need

| For | Install |
|---|---|
| Everything | The [.NET 11 SDK](https://dotnet.microsoft.com/download/dotnet/11.0) and Git |
| The desktop app | [Bun](https://bun.sh) and the [prerequisites of Tauri](https://v2.tauri.app/start/prerequisites/), Rust among them |
| The tests of the app in a browser | Chromium for Playwright: `bunx playwright install chromium`, once |
| A package on Linux | `mksquashfs`, from the package `squashfs-tools` |

`assets/` is reached through symbolic links. Git on Windows needs the Developer Mode of Windows and
`git config --global core.symlinks true` before you clone.

```bash
git clone https://github.com/thnhmai06/SlideFiller.git
cd SlideFiller
```

## The login for GitHub Packages

The OpenCV packages come from GitHub Packages, which asks for a login even for public packages. Create a
[personal access token (classic)](https://github.com/settings/tokens) with only the scope `read:packages`, and set two
environment variables before you restore:

| Variable | Value |
|---|---|
| `GITHUB_USERNAME` | Your GitHub user name |
| `GITHUB_TOKEN` | The token |

`dotnet` reads them from the environment and not from `.env`. A restore that fails with `401` for `nuget.pkg.github.com` means
that one of them is missing or the token has expired.

## The Syncfusion key

The key is optional. Only the slide previews use it: without it they carry a trial watermark, and everything else works, the
tests included. To use one, copy `.env.example` to `.env` and fill in what you have:

| Variable | Value |
|---|---|
| `SYNCFUSION_LICENSE_KEY` | Your license key. The build reads it from `.env` first, then from the environment |
| `SYNCFUSION_API_KEY` | Your key for the Syncfusion MCP server in `.mcp.json`, for AI agents only |

Never commit `.env`.

## Run the daemon

Run the .NET commands in `daemon/`:

```bash
cd daemon
dotnet build SlideFiller.slnx
dotnet run --project src/SlideFiller.Daemon/SlideFiller.Daemon.csproj -- serve
```

The daemon has no window. It logs on stderr, and `Ready on pipe …` means that a client can connect. It stops with Ctrl+C or
Ctrl+D. A second daemon on the same pipe says that one is already running and exits.

To keep your own runs and settings out of it, give it a data folder and a pipe of its own:

```bash
export SLIDEFILLER_USER_PATH=/tmp/slidefiller-dev
dotnet run --project src/SlideFiller.Daemon/SlideFiller.Daemon.csproj -- serve --pipe dev
```

The pipe alone is not enough: both daemons would share one database.

## Run the app

The app starts the daemon by itself. Build the daemon first, then name the program:

```bash
cd clients/desktop
bun install
SLIDEFILLER_DAEMON=<path of the built SlideFiller.Daemon> bun run tauri dev
```

The page reloads when you save a TypeScript file, and the Rust side is built again when you save a Rust file. The daemon
is not: build it and start the app again.

| Variable | What it changes for the app |
|---|---|
| `SLIDEFILLER_DAEMON` | The daemon it starts |
| `SLIDEFILLER_PIPE` | The pipe it connects to |
| `SLIDEFILLER_USER_PATH` | The data folder, also of the daemon it starts |

Set the last two to keep your own runs and settings out of it. Quit the SlideFiller you use first: only one app runs at a
time, and a second one only brings up the window of the first.

To work on one component without a daemon, run `bun run storybook`: it shows every component with its states.

## Make a package

`bun run pack` in `clients/desktop` makes the package of the system it runs on, in `release/`. See
[Packages and updates](/delivery/packages#making-a-package).
