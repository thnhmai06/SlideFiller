/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: export-logs.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Files } from "@/platform/platform";

/** Asks where to put every log in one file, for a bug report, makes it and shows it in its folder. */
export async function exportLogs(files: Files): Promise<void> {
  // Swedish writes a day as 2026-12-28.
  const day = new Date().toLocaleDateString("sv");
  const path = await files.exportLogs(`SlideFiller-logs-${day}.zip`);
  if (path) await files.reveal(path).catch(() => {});
}
