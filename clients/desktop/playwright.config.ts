/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: playwright.config.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { defineConfig } from "@playwright/test";

const url = "http://localhost:1430";

export default defineConfig({
  testDir: "e2e",
  testMatch: "*.spec.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: 2, // each test runs a daemon of its own
  use: { baseURL: url, viewport: { width: 1200, height: 800 }, trace: "retain-on-failure" },
  webServer: { command: "bun run dev --mode e2e --port 1430", url, reuseExistingServer: false },
});
