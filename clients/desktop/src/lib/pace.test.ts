/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: pace.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { pace } from "./pace";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

test("what comes alone is done at once, and a burst after it together", () => {
  const act = vi.fn();
  const paced = pace(100, act);
  paced.ask();
  paced.ask();
  vi.advanceTimersByTime(1);
  expect(act).toHaveBeenCalledTimes(1);

  paced.ask();
  paced.ask();
  vi.advanceTimersByTime(98);
  expect(act).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(2);
  expect(act).toHaveBeenCalledTimes(2);

  vi.advanceTimersByTime(500);
  paced.ask();
  vi.advanceTimersByTime(1);
  expect(act).toHaveBeenCalledTimes(3);
});

test("cancel drops what was asked for", () => {
  const act = vi.fn();
  const paced = pace(100, act);
  paced.ask();
  paced.cancel();
  vi.advanceTimersByTime(500);
  expect(act).not.toHaveBeenCalled();
});
