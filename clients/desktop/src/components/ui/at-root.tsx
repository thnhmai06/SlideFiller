/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: at-root.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { ReactNode } from "react";
import { createPortal } from "react-dom";

/** Draws at the root of the app: a section clips what sticks out of it. */
export function AtRoot({ children }: { children: ReactNode }) {
  return createPortal(children, document.querySelector(".kit") ?? document.body);
}
