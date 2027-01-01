/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: notices.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { expect, test } from "vitest";
import { type Library, writeNotices } from "./notices";

const library = (name: string, license: string, ...texts: string[]): Library => ({ name, license, owner: "", texts });

test("a text that libraries share is written once, under all of them", () => {
  const notices = writeNotices(
    [library("one 1.0", "MIT", "Shared text"), library("two 2.0", "MIT", "Shared text")],
    {},
  );
  expect(notices.split("Shared text")).toHaveLength(2);
  expect(notices).toContain("one 1.0 | MIT\ntwo 2.0 | MIT\n");
});

test("a library without a text is listed when its license or its own text is kept", () => {
  const notices = writeNotices([library("one 1.0", "MIT OR Zlib"), library("two 2.0", "")], { two: "Text of two" });
  expect(notices).toContain("one 1.0 | MIT OR Zlib\ntwo 2.0\n");
  expect(notices).toContain("Text of two");
});

test("a library whose license is not known stops the package", () => {
  expect(() => writeNotices([library("one 1.0", "Zlib")], {})).toThrow("one 1.0");
});
