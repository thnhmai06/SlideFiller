/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: settings.spec.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { expect, test } from "./test";

test("saves what changed to the daemon and shows what it refuses", async ({ app }) => {
  await expect(app.getByRole("heading", { name: "New" })).toBeVisible();
  await app.keyboard.press("Control+,");
  const settings = app.getByRole("dialog", { name: "Settings" });
  const save = settings.getByRole("button", { name: "Save", exact: true });
  await settings.getByRole("button", { name: "Network" }).click();
  const timeout = settings.getByLabel("Download timeout (seconds)");
  await expect(timeout).toHaveValue("30");
  await expect(save).toBeDisabled();

  await timeout.fill("0");
  await save.click();
  await expect(settings.getByRole("alert").filter({ hasText: "Enter at least 1" })).toBeVisible();

  await timeout.fill("45");
  await save.click();
  await expect(save).toBeDisabled();
  await app.reload();
  await expect(app.getByRole("heading", { name: "New" })).toBeVisible();
  await app.keyboard.press("Control+,");
  await settings.getByRole("button", { name: "Network" }).click();
  await expect(timeout).toHaveValue("45");

  await settings.getByRole("button", { name: "Restore defaults" }).click();
  await app.getByRole("dialog", { name: "Restore the defaults?" }).getByRole("button", { name: "Restore" }).click();
  await expect(timeout).toHaveValue("30");
});

test("keeps unsaved changes until the user says otherwise", async ({ app }) => {
  await expect(app.getByRole("heading", { name: "New" })).toBeVisible();
  await app.keyboard.press("Control+,");
  const settings = app.getByRole("dialog", { name: "Settings" });
  await settings.getByRole("button", { name: "Performance" }).click();
  const atOnce = settings.getByLabel("Worksheets at once");
  await atOnce.fill("2");

  // A shortcut goes past the question, and the draft is still there.
  await app.keyboard.press("Control+1");
  await app.keyboard.press("Control+,");
  await settings.getByRole("button", { name: "Performance" }).click();
  await expect(atOnce).toHaveValue("2");

  await app.keyboard.press("Escape");
  const question = app.getByRole("dialog", { name: "Save your changes?" });
  await expect(question).toContainText("You have 1 unsaved change.");
  await app.keyboard.press("Escape");
  await expect(question).toHaveCount(0);
  await app.keyboard.press("Escape");
  await question.getByRole("button", { name: "Discard changes" }).click();
  await expect(app.getByRole("dialog")).toHaveCount(0);
});

test("fits the smallest window", async ({ app }) => {
  await app.setViewportSize({ width: 800, height: 600 }); // the least of tauri.conf.json
  await expect(app.getByRole("heading", { name: "New" })).toBeVisible();
  await app.keyboard.press("Control+,");
  const settings = app.getByRole("dialog", { name: "Settings" });
  await expect(settings.getByRole("heading", { name: "Settings" })).toBeInViewport({ ratio: 1 });
  await expect(settings.getByRole("button", { name: "Save", exact: true })).toBeInViewport({ ratio: 1 });
});

test("turns motion off at once, but for the splash and the logo", async ({ app }) => {
  await app.emulateMedia({ colorScheme: "light" });
  await app.evaluate(() => {
    document.startViewTransition = () => {
      throw new Error("the theme moves");
    };
  });
  await expect(app.getByRole("heading", { name: "New" })).toBeVisible();
  await app.keyboard.press("Control+,");
  const settings = app.getByRole("dialog", { name: "Settings" });
  const still = settings.getByRole("switch", { name: "Turn off motion" });
  await expect(still).not.toBeChecked();
  await still.click();
  await expect(still).toBeChecked();
  await expect(still).toHaveCSS("transition-property", "none");
  await settings.getByRole("button", { name: "Dark", exact: true }).click();
  await expect(app.locator(".dark .kit")).toBeVisible();

  await app.reload();
  await expect(app.locator(".kit-splash")).toHaveCSS("transition-property", "opacity");
  await expect(app.locator(".kit-splash .sg-brandreveal__icon")).not.toHaveCSS("animation-name", "none");
  await expect(app.locator(".kit-tabs, .sg-tabpill__ind").first()).toHaveCSS("transition-property", "none");
});

test("shows the log of the daemon", async ({ app }) => {
  await expect(app.getByRole("heading", { name: "New" })).toBeVisible();
  await app.keyboard.press("Control+,");
  await app.getByRole("button", { name: "Diagnostics" }).click();
  await expect(app.getByRole("log")).toContainText("Ready on pipe");
});

test("exports the logs and shows the file in its folder", async ({ app, files }) => {
  await app.keyboard.press("Control+,");
  await app.getByRole("button", { name: "Diagnostics" }).click();
  files.next("/somewhere/logs.zip");
  await app.getByRole("button", { name: "Export logs" }).click();
  await expect.poll(() => files.opened).toEqual([{ how: "reveal", path: "/somewhere/logs.zip" }]);
});

test("About tells of the daemon and opens pages outside", async ({ app }) => {
  await app.getByRole("button", { name: "About" }).click();
  const about = app.getByRole("dialog", { name: "About" });
  await expect(about.getByText("Current version:")).toBeVisible();
  await expect(about.getByText("Updates not checked")).toBeVisible();
  await about.getByRole("link", { name: "Report an issue" }).click();
  const calls = await app.evaluate(() => window.shellCalls);
  expect(calls.find(([call]) => call === "openPage")?.[1]).toMatch(
    /\/issues\/new\?template=bug_report\.yml&version=\d[^&]*&system=linux$/,
  );
});
