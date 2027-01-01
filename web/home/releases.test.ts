/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: releases.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { expect, test } from "bun:test";
import { newest } from "./src/releases.js";

const release = (tag_name: string, day: number, rest = {}) => ({
  tag_name,
  draft: false,
  prerelease: false,
  published_at: `2027-01-0${day}T00:00:00Z`,
  assets: [{ name: "SlideFiller-win-x64-Portable.zip" }],
  ...rest,
});

test("the pre-release channel offers what was published last", () => {
  const stable = release("v2.0.0", 2);
  const early = release("v2.1.0-beta.1", 3, { prerelease: true });
  expect(newest([stable, early])?.tag_name).toBe("v2.1.0-beta.1");
  expect(newest([release("v2.0.0-beta.3", 1, { prerelease: true }), stable])?.tag_name).toBe("v2.0.0");
});

test("a draft and a release whose packages are still being made are not offered", () => {
  const list = [release("v3", 4, { draft: true }), release("v2.1.0", 3, { assets: [] }), release("v2.0.0", 2)];
  expect(newest(list)?.tag_name).toBe("v2.0.0");
  expect(newest([])).toBeUndefined();
});
