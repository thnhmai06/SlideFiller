/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: run-logs.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { useStore } from "zustand";
import { LogBox, type LogBoxProps } from "./log-box";
import type { Line, LogState } from "./run-log";
import { useRunsView } from "./runs-view";

const NONE: Line[] = [];

/** The log box of a row, which alone follows its lines. */
export function RowLog({
  lines,
  ...props
}: Omit<LogBoxProps, "lines"> & { lines: (state: LogState) => Line[] | undefined }) {
  const found = useStore(useRunsView().logs.store, lines);
  return <LogBox {...props} lines={found ?? NONE} />;
}
