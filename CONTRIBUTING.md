# Contributing to SlideFiller

By taking part you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Report a bug or suggest a change

Open an [issue](https://github.com/thnhmai06/SlideFiller/issues). For a bug, write down the steps that lead to it, what you expected and what happened instead. If you can, attach a small template and workbook that show it.

**Settings > Diagnostics > Export logs** packs the logs into one file. If the app does not open, they are in the `Logs` folder of SlideFiller's data folder: `Data` in the folder you unpacked on Windows, and `SlideFiller-Data` beside the app on Linux and macOS. The log of a run contains the names and paths of runs, files, worksheets and columns. Read it before you post it.

For a larger change, open an issue before you write code, so we can agree on the approach.

## Change the code

[Build and run](docs/dev/getting-started/build-and-run.md) takes you from a clone to the app running with your changes, and [Test and debug](docs/dev/getting-started/test-and-debug.md) shows how to run the tests and find a fault. The build needs a token for GitHub Packages; the page explains how to get one.

## Before you open a pull request

[Pull requests](docs/dev/contributing/pull-requests.md) has the whole way. In short:

- Branch from `main` and open the pull request against `main`.
- Read the page about the area you change in the [developer documentation](docs/dev/README.md). [Common changes](docs/dev/contributing/common-changes.md) lists the places a new message, problem or setting has to reach.
- When you add or remove a library, a tool, a font or a picture, change [ACKNOWLEDGEMENTS.md](ACKNOWLEDGEMENTS.md) too.
- Keep the rules in [AGENTS.md](AGENTS.md): the dependencies between projects, the coding style and the checklist. It is written for coding agents, but it holds for everyone.
- Add a test that fails without your change.
- If you change a message, a field or an error that clients see, update [the protocol](docs/dev/protocol/README.md) in the same commit.
- If users will notice the change, add a line under `[Unreleased]` in [CHANGELOG.md](CHANGELOG.md) and update the [documentation](docs/guide) in both languages.
- Run all tests. CI tests a branch on Windows, Linux and macOS, each on x64 and ARM64.
