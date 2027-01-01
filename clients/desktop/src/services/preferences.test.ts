/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: preferences.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { expect, test, vi } from "vitest";
import { createPreferences } from "./preferences";

const file = (content: unknown) => ({ load: async () => content, save: vi.fn(async () => {}) });

test("load_noFile_isInEnglish", async () => {
  expect((await createPreferences(file(null))).getState()).toEqual({
    language: "en",
    theme: "system",
    still: false,
    closeToTray: false,
    updateTold: "",
  });
});

test("load_brokenFields_keepsTheGoodOnes", async () => {
  const stored = { language: "xx", theme: "dark", still: 1, closeToTray: "yes", updateTold: 2, old: 1 };

  const preferences = await createPreferences(file(stored));

  expect(preferences.getState()).toEqual({
    language: "en",
    theme: "dark",
    still: false,
    closeToTray: false,
    updateTold: "",
  });
});

test("change_savesTheWholeFile", async () => {
  const target = file(null);
  const preferences = await createPreferences(target);

  preferences.setState({ closeToTray: true });

  expect(target.save).toHaveBeenCalledExactlyOnceWith({
    language: "en",
    theme: "system",
    still: false,
    closeToTray: true,
    updateTold: "",
  });
});
