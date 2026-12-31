/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: pace.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/**
 * Runs `act` soon after it is asked for, but at most once in `delay` milliseconds: what comes alone is not held back, and
 * what comes in a burst is done together.
 */
export function pace(delay: number, act: () => void) {
  let due: ReturnType<typeof setTimeout> | undefined;
  let last = Number.NEGATIVE_INFINITY;
  return {
    ask(): void {
      due ??= setTimeout(
        () => {
          due = undefined;
          last = performance.now();
          act();
        },
        Math.max(0, last + delay - performance.now()),
      );
    },
    cancel(): void {
      clearTimeout(due);
      due = undefined;
    },
  };
}
