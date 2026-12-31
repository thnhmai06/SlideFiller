/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: use-drag-order.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { expect, test } from "vitest";
import { movedIndex, moveItem } from "./use-drag-order";

test("moving an item shifts the ones between", () => {
  expect(moveItem(["a", "b", "c", "d"], 0, 2)).toEqual(["b", "c", "a", "d"]);
  expect(moveItem(["a", "b", "c", "d"], 3, 1)).toEqual(["a", "d", "b", "c"]);
});

test("a place kept by index follows its item", () => {
  for (const [from, to] of [
    [0, 2],
    [3, 1],
    [1, 1],
  ]) {
    const list = ["a", "b", "c", "d"];
    const moved = moveItem(list, from, to);
    expect(list.map((_, index) => moved[movedIndex(index, from, to)])).toEqual(list);
  }
});
