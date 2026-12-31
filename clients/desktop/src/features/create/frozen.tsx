/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: frozen.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { ReactNode } from "react";
import { useLocked } from "./draft-context";

/** The controls that edit the draft. They are disabled while it is locked, and the layout is as without it. */
export function Frozen({ children }: { children: ReactNode }) {
  return (
    <fieldset className="kit-frozen" disabled={useLocked()}>
      {children}
    </fieldset>
  );
}
