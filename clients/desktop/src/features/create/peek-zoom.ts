/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: peek-zoom.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { type RefObject, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { type Box, clampZoom, FIT, turnZoom, zoomBox } from "./zoom";

type Point = { x: number; y: number };

/** The zoom of the preview. `frame` has the size of the zoom and scrolls in `view`. */
export function usePeekZoom(view: RefObject<HTMLElement | null>, frame: RefObject<HTMLElement | null>) {
  const [drawn, setDrawn] = useState<{ zoom: number; box?: Box }>({ zoom: FIT });
  /** The zoom that was asked for and is not drawn yet: more events may come before it is. */
  const next = useRef<{ zoom: number; box: Box } | null>(null);
  const turned = useRef(0);

  const zoomTo = (to: number | ((now: number) => number), at?: Point) => {
    const box = frame.current?.getBoundingClientRect();
    const seen = view.current?.getBoundingClientRect();
    if (!box || !seen) return;
    const now = next.current ?? { zoom: drawn.zoom, box };
    const zoom = clampZoom(typeof to === "number" ? to : to(now.zoom));
    const point = at ?? { x: seen.left + seen.width / 2, y: seen.top + seen.height / 2 };
    next.current = { zoom, box: zoomBox(now.box, seen, point, zoom / now.zoom) };
    setDrawn(next.current);
  };

  useLayoutEffect(() => {
    next.current = null;
    const element = view.current;
    if (!drawn.box || !element || !frame.current) return;
    const box = frame.current.getBoundingClientRect();
    element.scrollLeft += box.left - drawn.box.left;
    element.scrollTop += box.top - drawn.box.top;
  }, [drawn, view, frame]);

  const wheel = useEffectEvent((event: WheelEvent) => {
    event.preventDefault();
    const now = next.current?.zoom ?? drawn.zoom;
    const { zoom, turned: rest } = turnZoom(now, turned.current, event);
    turned.current = rest;
    if (zoom !== now) zoomTo(zoom, { x: event.clientX, y: event.clientY });
  });
  useEffect(() => {
    // Around the view, so that the wheel over a scrollbar zooms too. React's wheel listener cannot stop the page.
    const around = view.current?.parentElement;
    const listen = (event: WheelEvent) => wheel(event);
    around?.addEventListener("wheel", listen, { passive: false });
    return () => around?.removeEventListener("wheel", listen);
  }, [view]);

  return {
    zoom: drawn.zoom,
    /** Zooms around `at`, or the middle of the view. */
    zoomTo,
    reset() {
      next.current = null;
      turned.current = 0;
      setDrawn({ zoom: FIT });
    },
  };
}
