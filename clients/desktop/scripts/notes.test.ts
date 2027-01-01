/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: notes.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { expect, test } from "vitest";
import { releaseNotes } from "./notes";

const CHANGELOG = `# Changelog

## [Unreleased]

### Added

- Not out yet.

## [2.0.0] - 2027-01-05

### Added

- One run can use several
  workbooks.

## [1.0.0]

- Old.

[2.0.0]: https://example.org
`;

test("the notes are the section of the version, under its date", () => {
  expect(releaseNotes(CHANGELOG, "2.0.0", "2027-01-05")).toBe(
    "Date: 2027-01-05\n\n### Added\n\n- One run can use several\n  workbooks.\n",
  );
});

test("the last section ends before the links", () => {
  expect(releaseNotes(CHANGELOG, "1.0.0", "2026-01-01")).toBe("Date: 2026-01-01\n\n- Old.\n");
});

test("a version without a section gives the date only, whatever is unreleased", () => {
  for (const changelog of ["# Changelog\n", "## [2.0.0]", CHANGELOG]) {
    expect(releaseNotes(changelog, "0.0.1-dev", "2027-01-05")).toBe("Date: 2027-01-05\n");
  }
});
