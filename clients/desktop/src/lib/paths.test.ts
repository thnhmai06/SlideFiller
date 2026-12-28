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
