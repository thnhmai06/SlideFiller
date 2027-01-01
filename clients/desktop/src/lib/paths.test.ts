/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: paths.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { expect, test } from "vitest";
import { shortFolder } from "./paths";

test.each([
  ["/home/me/Templates", "/home/me/Templates"],
  ["D:\\School\\Documents of the year\\2026\\Templates", "D:\\…\\2026\\Templates"],
  ["/home/me/School/Documents of the year/2026/Templates", "/…/Documents of the year/2026/Templates"],
  [`D:\\a\\${"x".repeat(60)}`, `D:\\…\\${"x".repeat(60)}`],
  [`D:\\${"x".repeat(60)}`, `D:\\${"x".repeat(60)}`],
])("shortFolder_keepsTheRootAndTheLastFolders (%#)", (folder, expected) => {
  expect(shortFolder(folder)).toBe(expected);
});
