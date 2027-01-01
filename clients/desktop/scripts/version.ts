/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: version.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { notesOf } from "./notes";

/** Every file that holds the version, from the root of the repository, and where it stands in it. */
export const PLACES: Record<string, RegExp> = {
  "clients/desktop/src-tauri/tauri.conf.json": /(?<="version": ")[^"]+/,
  "clients/desktop/package.json": /(?<="version": ")[^"]+/,
  "clients/desktop/src-tauri/Cargo.toml": /(?<=^version = ")[^"]+/m,
  "clients/desktop/src-tauri/Cargo.lock": /(?<=^name = "slidefiller-desktop"\r?\nversion = ")[^"]+/m,
  "daemon/src/SlideFiller.Daemon/SlideFiller.Daemon.csproj": /(?<=<Version>)[^<]+/,
};

/** Gives every file, by its path in `PLACES`, the version. */
export function stamp(files: Record<string, string>, version: string): Record<string, string> {
  if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?$/.test(version)) {
    throw new Error(`${version} is not a version.`);
  }
  return Object.fromEntries(
    Object.entries(PLACES).map(([path, place]) => {
      const text = files[path] ?? "";
      if (!place.test(text)) throw new Error(`${path} has no version.`);
      return [path, text.replace(place, version)];
    }),
  );
}

/**
 * Gives what is under `[Unreleased]` the section of the version, and leaves an empty `[Unreleased]` above. The
 * changelog stays as it is when it has that section already or when nothing is unreleased.
 */
export function cutChangelog(changelog: string, version: string): string {
  if (notesOf(changelog, version) !== undefined || !notesOf(changelog, "Unreleased")) return changelog;
  return changelog.replace(/^## \[Unreleased\](\r?\n)/m, `## [Unreleased]$1$1## [${version}]$1`);
}
