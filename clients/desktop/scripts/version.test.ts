/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: version.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { cutChangelog, PLACES, stamp } from "./version";

const root = join(import.meta.dirname, "../../..");
const real = Object.fromEntries(Object.keys(PLACES).map((path) => [path, readFileSync(join(root, path), "utf8")]));

const CHANGELOG = "# Changelog\n\n## [Unreleased]\n\n- New.\n\n## [1.0.0]\n\n- Old.\n";

test("the repository holds 0.0.1-dev in every place", () => {
  for (const [path, place] of Object.entries(PLACES)) expect(real[path]?.match(place)?.[0], path).toBe("0.0.1-dev");
});

test("stamping changes the version of every file and nothing else", () => {
  for (const [path, text] of Object.entries(stamp(real, "2.0.0-beta.99"))) {
    expect(text, path).toBe(real[path]?.replace("0.0.1-dev", "2.0.0-beta.99"));
  }
});

test("a checkout with the line ends of Windows is stamped too", () => {
  const crlf = Object.fromEntries(Object.entries(real).map(([path, text]) => [path, text.replace(/\r?\n/g, "\r\n")]));
  for (const text of Object.values(stamp(crlf, "1.2.3"))) expect(text).toContain("1.2.3");
});

test("a file without its place and a text that is no version are refused", () => {
  const cargo = "clients/desktop/src-tauri/Cargo.lock";
  expect(() => stamp({ ...real, [cargo]: "" }, "1.2.3")).toThrow(cargo);
  expect(() => stamp(real, "v1.2.3")).toThrow("is not a version");
});

test("what is unreleased gets the section of the version, once", () => {
  const cut = cutChangelog(CHANGELOG, "2.0.0");

  expect(cut).toBe("# Changelog\n\n## [Unreleased]\n\n## [2.0.0]\n\n- New.\n\n## [1.0.0]\n\n- Old.\n");
  expect(cutChangelog(cut, "2.0.0")).toBe(cut);
  expect(cutChangelog(cut, "2.1.0")).toBe(cut); // nothing is unreleased
  expect(cutChangelog(CHANGELOG, "1.0.0")).toBe(CHANGELOG); // the section is there already
});
