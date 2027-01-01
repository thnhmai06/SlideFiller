---
title: Code conventions
---

How the code looks, so that a new part reads like the old ones. `.editorconfig`, Biome and `cargo fmt` check what a tool can
check. Where a rule here and the code around you differ, follow the code around you.

## C#

- A `record` for data, a `sealed class` for a service, `internal` unless another project needs it.
- File-scoped namespaces that follow the folders one to one. Primary constructors for services.
- `ConfigureAwait(false)` in all async code outside of tests.
- An expected failure is a [`Problem`](/architecture/problems), not an exception.
- Names have one to three words and say what a thing is, not how it works. A child does not repeat what its parent says:
  `Path`, `Name`, `SlideCount`. A value derived from state is a property and not a `GetXxx()` method.
- There is no `Utilities` and no `Helpers`. A helper is named for what it does and lives in its module, or in
  `SlideFiller.Shared` when it is general.
- Every public type and member has XML documentation. `#region` divides a long file; plain comments do not.
- Every source file, C# or not (TypeScript, JavaScript, Rust, CSS, HTML), carries the copyright header.
  `tools/ApplyCopyright` puts it in, and lists the files it leaves out because they are data of others.

### Folders

Domain projects are divided by concept (`Presentations/`, `Jobs/`, `Cropping/`), the others by role. A project has only the
folders it needs.

| Ring | Folder | What it holds |
|---|---|---|
| Application | `Ports/` | Interfaces that Infrastructure implements |
| Application | `Services/` | Classes that do the work: `Runtime`, `Checker` |
| Application | `Logic/` | Pure policies: `ImageSourcePolicy`, `TextComposer` |
| Application | `Models/` | Requests, summaries, progress |
| Application | `Messages/`, `Handlers/` | Requests and events inside the daemon, and what answers them |
| Infrastructure | `Adapters/` | Wrappers of a library: `OpenXml*`, `Excel*`, `Vips*` |
| Infrastructure | `Services/` | Implementations of ports |
| Infrastructure | `Persistence/` | `DbContext`, repositories, migrations |
| Infrastructure | `Serialization/` | JSON converters |

`Registration.cs` is at the root of a project.

## TypeScript

- A feature never imports another. What two of them need goes to `components/ui`, `services` or `lib`.
- No text in a component: it is in `src/i18n`, in both languages.
- What has a meaning is in a file without React, such as `draft.ts` or `runs-view.ts`, with its unit test beside it. The
  component shows it, with a story beside it.
- Nothing guesses what the daemon will do. A component shows what the [mirror](/desktop/state#the-mirror) holds.

## Rust

Only what a web page cannot do. The page decides, Rust carries it out: it moves messages without reading them and shows the
words the page gives it.

## Comments

A comment says why, when the code cannot. It is a full sentence in simple English. What the code does is in its names.
