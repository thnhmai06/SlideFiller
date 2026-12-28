import { expect, test, vi } from "vitest";
import { createPreferences } from "./preferences";

const file = (content: unknown) => ({ load: async () => content, save: vi.fn(async () => {}) });

test("load_noFile_isInEnglish", async () => {
  expect((await createPreferences(file(null))).getState()).toEqual({
    language: "en",
    theme: "system",
    still: false,
    closeToTray: false,
  });
});

test("load_brokenFields_keepsTheGoodOnes", async () => {
  const stored = { language: "xx", theme: "dark", still: 1, closeToTray: "yes", old: 1 };

  const preferences = await createPreferences(file(stored));

  expect(preferences.getState()).toEqual({ language: "en", theme: "dark", still: false, closeToTray: false });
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
  });
});
