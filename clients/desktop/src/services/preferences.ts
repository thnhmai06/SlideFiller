/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: preferences.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { createStore, type StoreApi } from "zustand/vanilla";
import type { PreferenceFile } from "@/platform/platform";

export const LANGUAGES = ["en", "vi"] as const;
export const THEMES = ["light", "dark", "system"] as const;
export type Language = (typeof LANGUAGES)[number];
export type Theme = (typeof THEMES)[number];

/** The settings of this app on this machine. The daemon keeps its own. */
export type Preferences = {
  language: Language;
  theme: Theme;
  still: boolean;
  closeToTray: boolean;
  /** The version whose update was already told of, or "". */
  updateTold: string;
};

/** Reads the file once and writes it at every change. */
export async function createPreferences(file: PreferenceFile): Promise<StoreApi<Preferences>> {
  const stored = ((await file.load()) ?? {}) as Partial<Record<keyof Preferences, unknown>>;
  const store = createStore<Preferences>(() => ({
    language: known(LANGUAGES, stored.language) ?? "en",
    theme: known(THEMES, stored.theme) ?? "system",
    still: stored.still === true,
    closeToTray: stored.closeToTray === true,
    updateTold: typeof stored.updateTold === "string" ? stored.updateTold : "",
  }));
  store.subscribe((preferences) => void file.save(preferences));
  return store;
}

function known<T>(values: readonly T[], value: unknown): T | undefined {
  return values.find((item) => item === value);
}
