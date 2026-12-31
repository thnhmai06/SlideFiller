/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: system-log.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { SystemLine } from "@/daemon/contract";

const SHOWN = new Set(["Information", "Warning", "Error", "Critical"]);

/** The lines of the daemon's log that people see. */
export function systemLines(text: string): SystemLine[] {
  return text.split("\n").flatMap((raw) => {
    if (!raw) return [];
    try {
      const line = JSON.parse(raw) as SystemLine;
      return SHOWN.has(line.level) ? [line] : [];
    } catch {
      return []; // cut off by a crash
    }
  });
}
