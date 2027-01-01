---
title: Continuous integration
---

Which workflow runs when, and what it checks. They are in `.github/workflows`.

```mermaid
flowchart LR
    P["Push, or pull request<br>ready for review"] -- "code changed" --> C["ci.yml: changes"]
    C -- "C# changed" --> D["daemon.yml"]
    C -- "Rust or TypeScript changed" --> T["desktop.yml"]
    C -- always --> I["integration.yml"]
    M["Pull request,<br>push to main"] --> Q["codeql.yml"]
    U[Push] -- "web/ or docs/ changed" --> S["docs.yml"]
    S -- "on main" --> W["Website"]
    R["Release published"] --> L["release.yml"] --> K["package.yml"]
```

| Workflow | What it does |
|---|---|
| `daemon.yml` | Builds the solution in Release and runs all .NET tests |
| `desktop.yml` | Checks types, style, logic and components of the page once, on Linux. Checks and tests the Rust side on each system |
| `integration.yml` | Builds the daemon and tests the Rust side against it on each system. On Linux x64 also the e2e tests |
| `docs.yml` | Tests and builds the website and checks these pages. Publishes from `main` |
| `package.yml` | Makes the six packages, for a release or by hand |
| `release.yml` | [Publishes a version](/delivery/releasing) |

## Systems

A push is tested on Windows x64, Linux x64 and macOS arm64. A pull request that is not a draft adds Windows arm64, Linux arm64
and macOS x64. The push of the same commit has tested the others, so together they are all six.

The push to a fork runs in the fork and not here. A pull request from one is therefore tested only on the three that a pull request adds, without
the e2e tests and without the checks of `docs.yml`. Start those by hand on a branch with its commits before you merge it.

A workflow started by hand tests all six.

`ci.yml` compares a branch with the point where it left `main` and starts only what the change can break. A change of the
examples in `daemon/tests/fixtures/protocol` starts the tests of the desktop too, because its contract is checked against them.

## Code scanning

CodeQL scans C#, TypeScript, Rust and the workflows on every pull request, on `main` and once a week. The tests of the daemon
are left out (`.github/codeql/codeql-config.yml`).

## Caches

Only `main` and pull requests save the caches of cargo, because the caches of a repository share 10 GB. NuGet has none:
loading it took longer than the restore.

## When it is red

- The results of the .NET tests are the artifact `test-results-{system}`, and the traces of failed e2e tests
  `playwright-traces`. Open a trace with `bunx playwright show-trace`.
- A test that is red only there is most often one that waits for a guessed time. See
  [Write a test](/getting-started/test-and-debug#write-a-test).
- The secret with the Syncfusion key is not given to pull requests from forks. Their previews have a watermark, and no test
  depends on it.
