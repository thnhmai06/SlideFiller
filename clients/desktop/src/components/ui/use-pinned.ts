/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: use-pinned.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { type RefObject, useLayoutEffect } from "react";

/** Tells the page how tall and wide its pinned bar has to be. `has`: the bar is drawn. */
export function usePinned(bar: RefObject<HTMLElement | null>, has: boolean) {
  useLayoutEffect(() => {
    const element = bar.current;
    const page = element?.closest<HTMLElement>(".kit-page");
    if (!has || !element || !page) return;
    const seen = new ResizeObserver(() => {
      page.style.setProperty("--side", getComputedStyle(page).paddingLeft);
      page.style.setProperty("--bar", `${element.offsetHeight}px`);
    });
    seen.observe(page);
    seen.observe(element);
    return () => seen.disconnect();
  }, [bar, has]);
}
