/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: release.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/**
 * What a release does to the files of the repository. Neither command needs `bun install`.
 *
 *   bun scripts/release.ts stamp <version>       gives the app and the daemon the version; the packaging runs it
 *   bun scripts/release.ts changelog <version>   gives what is unreleased in CHANGELOG.md the section of the version;
 *                                                run it by hand, for the pull request before a release
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { cutChangelog, PLACES, stamp } from "./version";

const root = resolve(import.meta.dirname, "../../..");
const read = (path: string) => readFileSync(join(root, path), "utf8");
const write = (path: string, text: string) => writeFileSync(join(root, path), text);

const [command, version] = process.argv.slice(2);
if (!version || (command !== "stamp" && command !== "changelog")) {
  throw new Error("Use: release.ts stamp|changelog <version>");
}
if (command === "stamp") {
  const files = Object.fromEntries(Object.keys(PLACES).map((path) => [path, read(path)]));
  for (const [path, text] of Object.entries(stamp(files, version))) write(path, text);
} else {
  write("CHANGELOG.md", cutChangelog(read("CHANGELOG.md"), version));
}
