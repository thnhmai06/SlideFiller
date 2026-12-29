# Releases

There is no installer: the app is one portable package with the daemon in the
folder `daemon/`. The packages are not signed.

The data goes with the package, outside of what an update replaces. The app chooses the folder (`folder.rs`) and gives it to
the daemon it starts in `SLIDEFILLER_USER_PATH`.

| System | An update replaces | The data |
|---|---|---|
| Windows | `current` in the unpacked folder | `Data` in the unpacked folder |
| Linux | the `.AppImage` | `SlideFiller-Data` beside it |
| macOS | the `.app` | `SlideFiller-Data` beside it |

When that folder cannot be written, or belongs to another user, the app shows only how to put that right and starts no daemon: it
never keeps the data elsewhere. This happens in the read-only place where macOS can run an app that was not moved after the
download, and in a folder of the system such as `/opt`. A build that Velopack did not package uses the local application data
folder.

`bun run pack` in `clients/desktop` makes the package of the system it runs on, with Velopack. The channel of the updates
is the name of the system, such as `linux-x64`. Only the package of macOS x64 is made on another system, macOS arm64, with
`--arch x64`, because the Intel machines take twice as long. Its daemon is tested there with Rosetta; an Intel machine runs
only the tests of a pull request, not the package. `package.yml` makes all six packages, for a release or when it is started
by hand, never on a push. Start it after a change of a library, of the build of the daemon or of the packaging.
`release.yml` puts the packages in a draft release when it is started by hand, and adds them to a release that is published
without. GitHub shows the buttons for both only once the files are on the default branch.

The daemon is published trimmed (`SlideFiller.Daemon.csproj`): the package is about a tenth smaller. Trimming loses the machine code of
.NET, so all but the large libraries is compiled again (`PublishReadyToRun`), which makes the start faster than uncut. `TieredPGO` is off: with it the
Open XML SDK ran unoptimised for the first ten seconds of a run, so 1,000 rows took twice as long. Only .NET and the libraries
that say they allow it are cut (`TrimMode` is `partial`), and what only reflection uses can be cut by mistake, which shows
when it is called and not when it is built. So `pack` runs `e2e/package.spec.ts` against the daemon it is about to pack. Work
with a new library or a new file format belongs in that test. `SLIDEFILLER_DAEMON` runs any e2e test against such a daemon.

The package holds `LICENSE.txt` and `THIRD-PARTY-NOTICES.txt`. `scripts/notices.ts` gathers the second from the libraries of
that system: the NuGet packages, the crates and the npm packages. `clients/desktop/licenses` has the texts of what brings none:
the fonts, the face model, OpenCV, and a few libraries under the name of their package. `pack` stops at a library whose license
it does not know; put its text there.

To release a version: raise it in `tauri.conf.json`, `Cargo.toml`, `package.json` and `SlideFiller.Daemon.csproj` (`pack.ts`
refuses when the first and the last differ), give its section in `CHANGELOG.md` its number, start `release.yml`, and publish
the draft.

The website shows the version and the sizes of the latest release, so `docs.yml` builds and publishes it again after each
run of `release.yml`. A release marked as a pre-release is never the latest for GitHub, and one without all six packages of
the download page stops the build of the website. After an edit of a release by hand, start `docs.yml` by hand.

`CHANGELOG.md` follows Keep a Changelog and is the source of the release notes. Changes a user notices go under
`[Unreleased]` in the same pull request. `scripts/notes.ts` cuts out the section of the version, or `[Unreleased]` when it
has none, and puts a line `Date: yyyy-MM-dd` before it, which `ReleaseNotes` in `Domain.Updates` reads. The build gets the
same date as `RELEASE_DATE`, which `AppRelease` reads. A build that Velopack did not package has no updates: `update.*`
always says `Idle`.

The daemon downloads an update and the app installs it, when it starts and no daemon runs: installing replaces the files
of the daemon too. The restart in About therefore waits for the lock of the daemon.
