---
title: Releasing a version
---

## The changelog

`CHANGELOG.md` follows Keep a Changelog and is the source of the release notes. Changes a user notices go under
`[Unreleased]` in the same pull request. `scripts/notes.ts` cuts out the section of the version, or `[Unreleased]` when it
has none, and puts a line `Date: yyyy-MM-dd` before it, which `ReleaseNotes` in `Domain.Updates` reads. The build gets the
same date as `RELEASE_DATE`, which `AppRelease` reads.

## Steps

The repository always holds the version `0.0.1-dev`, in `tauri.conf.json`, `Cargo.toml`, `Cargo.lock`, `package.json` and
`SlideFiller.Daemon.csproj`. Nobody raises it: Velopack takes nothing below 0.0.1. The version of a release is its
title.

On GitHub, create a release. Give it the version as its title, such as `v2.0.1` or `v1.0.0-beta.2`, and the same text as its
tag, on `main`. A description is optional. Choose **Latest** or **Pre-release**, and publish it. That starts `release.yml`,
from the files of the tag:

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

Publish `2.0.0-beta.3` as a **Pre-release** and try its packages as a new installation. `2.0.0-beta.2` does not see
pre-releases, so nobody is offered an update yet. Then edit the release, make it **Latest**, and try the update from
`2.0.0-beta.2`. The edit does not start `release.yml` again.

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
