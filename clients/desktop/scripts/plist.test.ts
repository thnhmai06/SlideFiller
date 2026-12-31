import { expect, test } from "vitest";
import app from "../src-tauri/tauri.conf.json";
import { infoPlist } from "./plist";

const entry = (key: string, value: string) => `<key>${key}</key>\n  <string>${value}</string>`;

test("the package of macOS asks for the system that its native libraries need", () => {
  const plist = infoPlist({ ...app, version: "2.1.0-beta.3" }, "icon.icns");
  expect(plist).toContain(entry("LSMinimumSystemVersion", "14.0"));
  expect(plist).toContain(entry("CFBundleIdentifier", "com.thnhmai06.slidefiller"));
  expect(plist).toContain(entry("CFBundleExecutable", "SlideFiller"));
  expect(plist).toContain(entry("CFBundleShortVersionString", "2.1.0"));
  expect(plist).toContain(entry("CFBundleVersion", "2.1.0-beta.3"));
});
