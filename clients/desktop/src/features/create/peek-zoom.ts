import { type RefObject, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { type Box, clampZoom, FIT, wheelFactor, zoomBox } from "./zoom";

/** How long the wheel rests until the slide takes the new size. A wheel does not say when it stops. */
const REST = 150;

type Point = { x: number; y: number };

/**
 * The zoom of the preview. `frame` has the size of the drawn zoom and scrolls in `view`. While the hand moves, only its
 * child is stretched; once it rests, the frame takes the new size. The picture has one size, so it blurs when large.
 */
export function usePeekZoom(view: RefObject<HTMLElement | null>, frame: RefObject<HTMLElement | null>) {
  const [drawn, setDrawn] = useState<{ zoom: number; box?: Box }>({ zoom: FIT });
  /** The zoom the stretched slide shows, and where. */
  const moving = useRef<{ zoom: number; box: Box } | null>(null);
  const rest = useRef<number>(undefined);

  const settle = () => {
    clearTimeout(rest.current);
    if (moving.current) setDrawn({ ...moving.current });
  };
  const stretch = (to: (now: number) => number, at: Point | undefined, smooth: boolean) => {
    const box = frame.current?.getBoundingClientRect();
    const seen = view.current?.getBoundingClientRect();
    const stage = frame.current?.firstElementChild as HTMLElement | null;
    if (!box || !seen || !stage) return;
    const now = moving.current ?? { zoom: drawn.zoom, box };
    const zoom = clampZoom(to(now.zoom));
    const point = at ?? { x: seen.left + seen.width / 2, y: seen.top + seen.height / 2 };
    const next = zoomBox(now.box, seen, point, zoom / now.zoom);
    moving.current = { zoom, box: next };
    stage.style.transformOrigin = "0 0";
    stage.style.transform = `translate(${next.left - box.left}px, ${next.top - box.top}px) scale(${next.width / box.width})`;
    clearTimeout(rest.current);
    if (smooth) rest.current = window.setTimeout(settle, REST);
    else settle();
  };

  useLayoutEffect(() => {
    const stage = frame.current?.firstElementChild as HTMLElement | null;
    if (stage) stage.style.transform = "";
    moving.current = null;
    const element = view.current;
    if (!drawn.box || !element || !frame.current) return;
    const box = frame.current.getBoundingClientRect();
    element.scrollLeft += box.left - drawn.box.left;
    element.scrollTop += box.top - drawn.box.top;
  }, [drawn, view, frame]);

  const wheel = useEffectEvent((event: WheelEvent) => {
    event.preventDefault();
    stretch((now) => now * wheelFactor(event), { x: event.clientX, y: event.clientY }, true);
  });
  useEffect(() => {
    // Around the view, so that the wheel over a scrollbar zooms too. React's wheel listener cannot stop the page.
    const around = view.current?.parentElement;
    const listen = (event: WheelEvent) => wheel(event);
    around?.addEventListener("wheel", listen, { passive: false });
    return () => {
      around?.removeEventListener("wheel", listen);
      clearTimeout(rest.current);
    };
  }, [view]);

  return {
    zoom: drawn.zoom,
    /** Zooms at once, around `at` or the middle of the view. */
    zoomTo: (to: number | ((now: number) => number), at?: Point) =>
      stretch(typeof to === "number" ? () => to : to, at, false),
    /** Ends a zoom under way, before something else moves the slide. */
    settle,
    reset() {
      clearTimeout(rest.current);
      moving.current = null;
      setDrawn({ zoom: FIT });
    },
  };
}
