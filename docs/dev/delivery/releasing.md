---
title: Releasing a version
---

## The changelog

`CHANGELOG.md` follows Keep a Changelog and is the source of the release notes. Changes a user notices go under
`[Unreleased]` in the same pull request. Every version gets a section of its own by a pull request before it is
released. `scripts/notes.ts` cuts that section out and puts a line `Date: yyyy-MM-dd` before it, which `ReleaseNotes` in
`Domain.Updates` reads. The build gets the same date as `RELEASE_DATE`, which `AppRelease` reads. A version without a
section, such as `0.0.1-dev`, has the date only.

## Steps

The repository always holds the version `0.0.1-dev`, in `tauri.conf.json`, `Cargo.toml`, `Cargo.lock`, `package.json` and
`SlideFiller.Daemon.csproj`. Nobody raises it: Velopack takes nothing below 0.0.1. The version of a release is its
title.

1. In `clients/desktop`, run `bun scripts/release.ts changelog <version>`, such as `2.0.0-beta.3`. It moves what is under
   `[Unreleased]` into a new section `[<version>]`. It changes nothing when the section is there already or nothing is
   unreleased.
2. Merge that change to `main` in a pull request.
3. On GitHub, create a release. Give it the version as its title, such as `v2.0.1` or `v1.0.0-beta.2`, and the same text
   as its tag, on `main`. A description is optional. Choose **Latest** or **Pre-release**, and publish it.

Publishing starts `release.yml`, from the files of the tag:

1. `check` holds the release as a pre-release, so the website keeps offering the old one while there are no packages. It
   stops when `CHANGELOG.md` has no section for the version, when the title is not `v` and a version, or when the title
   differs from the tag.
2. `package` makes the packages with `package.yml`, which runs `scripts/release.ts stamp` to give them the version.
3. `upload` adds the packages, then the lists the apps look for. It adds the notes of the changelog below the description,
   and makes the release what was chosen: latest, pre-release or neither. When a release published later is the latest by
   then, it stays the latest.

A pre-release has a section too, so `[Unreleased]` no longer holds its changes. The section of a final version, such as
`[2.0.0]`, has to gather the changes of its betas and what is still under `[Unreleased]`. Write it by hand: the command
of step 1 moves only what is unreleased.

Publish `2.0.0-beta.3` as a **Pre-release** and try its packages as a new installation. `2.0.0-beta.2` does not see
pre-releases, so nobody is offered an update yet. Then edit the release, make it **Latest**, and try the update from
`2.0.0-beta.2`. The edit does not start `release.yml` again.

Before you take the pictures of the guide (`bun run shots`), give the files the coming version with
`bun scripts/release.ts stamp <version>` in `clients/desktop`, and build the daemon. Otherwise About shows `0.0.1-dev`.
Discard the change of the five files afterwards.

### When it fails

The release stays a pre-release until `upload` has finished.

- **No section for the version:** delete the release and its tag, add the section in a pull request, and create them
  again.
- **Wrong title or tag:** delete the release and its tag, and create them again.
- **`package` or `upload` failed:** choose **Re-run failed jobs**. Do not re-run all jobs: after the release was held, what
  was chosen cannot be read any more, and a release that was not a pre-release becomes the latest.
- **The fix needs a commit:** delete the release and its tag, and create them again on the new commit. Add the fix to
  the section of the version.
