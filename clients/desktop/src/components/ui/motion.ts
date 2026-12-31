/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: motion.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/** Whether the user turned motion off in the settings, or asked the system for less. */
export const isStill = () =>
  "still" in document.documentElement.dataset || matchMedia("(prefers-reduced-motion: reduce)").matches;

export const EASING = "cubic-bezier(.33,1,.68,1)";
