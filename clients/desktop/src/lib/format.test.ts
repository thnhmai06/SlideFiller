/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: format.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { expect, test, vi } from "vitest";

test("the day of a release is the same everywhere", async () => {
  vi.stubEnv("TZ", "America/New_York");
  vi.resetModules();
  const { formatDateTime, formatDayOfRelease } = await import("./format");
  expect(formatDateTime("2026-12-24T00:00:00Z")).toContain("23");
  expect(formatDayOfRelease("2026-12-24T00:00:00Z")).toContain("24");
});

test.each(["America/New_York", "Asia/Ho_Chi_Minh"])("a log reads the same in every region (%s)", async (zone) => {
  vi.stubEnv("TZ", zone);
  vi.resetModules();
  const { logSize, logTime } = await import("./format");
  expect(logTime("2026-12-27T17:09:35.1398362+07:00")).toBe("27/12/2026 17:09:35 +07:00");
  expect(logTime("2026-12-27T17:09:35Z")).toBe("27/12/2026 17:09:35 +00:00");
  expect(logSize(2516582)).toBe("2.4 MB");
  expect(logSize(900)).toBe("1 KB");
});
