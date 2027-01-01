/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: navigation.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { expect, test } from "vitest";
import type { Run, Status } from "@/daemon/contract";
import { shortcut, startTab } from "./navigation";

const runs = (...statuses: Status[]) => statuses.map((status) => ({ status }) as Run);

test("startTab_aRunThatIsNotOver_opensProgress", () => {
  expect(startTab(runs("Complete", "Paused"))).toBe("progress");
  expect(startTab(runs("Pending"))).toBe("progress");
  expect(startTab(runs("Running"))).toBe("progress");
});

test("startTab_nothingToGoOn_opensCreate", () => {
  expect(startTab([])).toBe("create");
  expect(startTab(runs("Complete", "Failed", "Cancelled"))).toBe("create");
});

test("shortcut_controlWithANumberOrAComma_namesTheTarget", () => {
  const press = (key: string, held: object = { ctrlKey: true }) =>
    shortcut({ key, ctrlKey: false, metaKey: false, ...held });

  expect(["1", "2", "3", ","].map((key) => press(key))).toEqual(["create", "progress", "results", "settings"]);
  expect(press("1", { metaKey: true })).toBe("create");
  expect(press("1", {})).toBeNull();
  expect(press("4")).toBeNull();
});
