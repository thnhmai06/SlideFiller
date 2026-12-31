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
`release.yml` makes them when a release is published. GitHub shows the button of `package.yml` only once the file is on the
default branch.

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

The download page of the website reads the version and the sizes of the latest release from GitHub when it is opened. A
release marked as a pre-release is never the latest for GitHub.

`CHANGELOG.md` follows Keep a Changelog and is the source of the release notes. Changes a user notices go under
`[Unreleased]` in the same pull request. `scripts/notes.ts` cuts out the section of the version, or `[Unreleased]` when it
has none, and puts a line `Date: yyyy-MM-dd` before it, which `ReleaseNotes` in `Domain.Updates` reads. The build gets the
same date as `RELEASE_DATE`, which `AppRelease` reads. A build that Velopack did not package has no updates: `update.*`
always says `Idle`.

The daemon downloads an update and the app installs it, when it starts and no daemon runs: installing replaces the files
of the daemon too. The restart in About therefore waits for the lock of the daemon.

## Releasing a version

The repository always holds the version `0.0.1-dev`, in `tauri.conf.json`, `Cargo.toml`, `Cargo.lock`, `package.json` and
`SlideFiller.Daemon.csproj`. Nobody raises it: Velopack takes nothing below 0.0.1. The version of a release is its
title.

On GitHub, create a release. Give it the version as its title, such as `v2.0.1` or `v1.0.0-beta.2`, and the same text as its
tag, on `main`. A description is optional. Choose **Latest** or **Pre-release**, and publish it. That starts `release.yml`, from the
files of the tag:

1. `check` holds the release as a pre-release, so the website keeps offering the old one while there are no packages. It
   stops when the title is not `v` and a version, or differs from the tag.
2. `changelog` gives what is under `[Unreleased]` in `CHANGELOG.md` of `main` the section of the version, and pushes that.
   It does nothing when the section is there already or nothing is unreleased. The packages do not wait for it.
3. `package` makes the packages with `package.yml`, which runs `scripts/release.ts stamp` to give them the version.
4. `upload` adds the packages, then the lists the apps look for. It adds the notes of the changelog below the description,
   and makes the release what was chosen: latest, pre-release or neither. When a release published later is the latest by
   then, it stays the latest.

A pre-release takes what is under `[Unreleased]`, so a final version after it would tell only what came later. Before you
publish the final one, give it a section of its own in a pull request, such as `[2.0.0]`, with the changes of its
pre-releases and what is still under `[Unreleased]`. `release.yml` uses that section as it is.

Publish `2.0.0-beta.3` as **Latest**, not as a pre-release: `2.0.0-beta.2` does not see pre-releases.

Before you take the pictures of the guide (`bun run shots`), give the files the coming version with
`bun scripts/release.ts stamp <version>` in `clients/desktop`, and build the daemon. Otherwise About shows `0.0.1-dev`.
Discard the change of the five files afterwards.

### When it fails

The release stays a pre-release until `upload` has finished.

- **Wrong title or tag:** delete the release and its tag, and create them again.
- **`package` or `upload` failed:** choose **Re-run failed jobs**. Do not re-run all jobs: after the release was held, what
  was chosen cannot be read any more, and a release that was not a pre-release becomes the latest.
- **The fix needs a commit:** delete the release and its tag, and create them again on the new commit. The changelog of
  `main` has the section of the version by then, so add the fix there.
- **`changelog` failed because `main` changed `CHANGELOG.md` after the tag:** give the version its section by hand, in a
  pull request. After another failure, such as a push that came too late, choose **Re-run failed jobs**.

## Setting up the repository

Once, so that `changelog` can push to `main`:

1. `ssh-keygen -t ed25519 -N "" -f changelog_key`, outside of the repository.
2. Add `changelog_key.pub` as a deploy key of the repository, with write access.
3. Make an environment `release`, restricted to the tags `v*`, and give it the secret `CHANGELOG_KEY` with the content of
   `changelog_key`.
4. Add deploy keys to the bypass list of the ruleset of `main`.
5. Delete `changelog_key` and `changelog_key.pub`.
