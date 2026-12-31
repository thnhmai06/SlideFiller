/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: scroll-to-opened.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { isStill } from "./motion";

const PARTS = ".sg-disc, .kit-run__item";
const HEAD = ":scope > :is(.sg-disc__head, .kit-run__head)";

/** How much of the top of `scroller` the heads that stay in view around `part` cover. */
function covered(part: Element, scroller: Element): number {
  let height = 0;
  let outer = part.parentElement?.closest(PARTS);
  while (outer && scroller.contains(outer)) {
    const head = outer.querySelector<HTMLElement>(HEAD);
    if (head && getComputedStyle(head).position === "sticky") height += head.offsetHeight;
    outer = outer.parentElement?.closest(PARTS);
  }
  return height;
}

/** The boxes `part` scrolls in, the page last. */
function scrollersOf(part: Element): HTMLElement[] {
  const found: HTMLElement[] = [];
  for (let box = part.parentElement; box; box = box.parentElement)
    if (box.scrollHeight > box.clientHeight && /auto|scroll/.test(getComputedStyle(box).overflowY)) found.push(box);
  return found;
}

const px = (value: string) => Number.parseFloat(value) || 0;

/** Where `scroller` has to scroll to for `part` to begin right under what stays in view there. */
function placeIn(scroller: HTMLElement, part: Element): number {
  const room = px(getComputedStyle(scroller).scrollPaddingTop) + px(getComputedStyle(part).scrollMarginTop);
  const above = part.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
  const place = scroller.scrollTop + above - room - covered(part, scroller);
  return Math.max(0, Math.min(place, scroller.scrollHeight - scroller.clientHeight));
}

/**
 * Brings a part that was just opened to the top of the view, in every box it scrolls in. Two smooth scrolls at once stop
 * each other, so only the outermost box that has to move glides.
 */
export function scrollToOpened(part: HTMLElement): void {
  const behavior = isStill() ? "auto" : "smooth";
  const boxes = scrollersOf(part);
  const from = boxes.map((box) => box.scrollTop);
  // From the inside out, each at once: where the outer one has to go depends on the inner ones.
  for (const box of boxes) box.scrollTop = placeIn(box, part);
  const last = boxes.findLastIndex((box, index) => Math.abs(box.scrollTop - from[index]) > 1);
  if (last < 0) return;
  const top = boxes[last].scrollTop;
  boxes[last].scrollTop = from[last];
  boxes[last].scrollTo({ top, behavior });
}
