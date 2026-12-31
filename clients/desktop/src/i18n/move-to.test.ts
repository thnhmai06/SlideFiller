import { expect, test } from "vitest";
import { en } from "./en";
import { vi } from "./vi";

test("the dropdown of a lost rule names its target in the words of the language", () => {
  expect([en.rules.columns.moveTo("placeholder"), en.rules.columns.moveTo("shape")]).toEqual([
    "Move to another placeholder…",
    "Move to another shape…",
  ]);
  expect([vi.rules.columns.moveTo("placeholder"), vi.rules.columns.moveTo("shape")]).toEqual([
    "Chuyển sang chỗ điền khác…",
    "Chuyển sang khung ảnh khác…",
  ]);
});
