/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: marks.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Page } from "../../clients/desktop/e2e/test";

type Locator = ReturnType<Page["locator"]>;
/** What gets the next number, and where on it the number stands, as shares of its box. Beside the upper left corner, unless told. */
export type Mark = Locator | [what: Locator, x: number, y: number];

const RADIUS = 12;

/** Draws 1, 2, 3… on the parts of the app, for the table below the picture. Answers what takes them away. */
export async function drawMarks(page: Page, marks: Mark[], within?: Locator): Promise<() => Promise<void>> {
  const window = page.viewportSize();
  const edge = within ? await within.boundingBox() : window && { x: 0, y: 0, ...window };
  if (!edge) throw new Error("The part to take a picture of is not on the screen.");
  const inside = (at: number, from: number, size: number) =>
    Math.min(from + size - RADIUS - 1, Math.max(from + RADIUS + 1, at));
  const places = [];
  for (const [index, mark] of marks.entries()) {
    const [what, x, y] = Array.isArray(mark) ? mark : ([mark, 0, 0] as const);
    const box = await what.first().boundingBox();
    if (!box) throw new Error(`Number ${index + 1} has nothing to stand on: ${what}`);
    // Aside, so that it leaves the words readable.
    const aside = Array.isArray(mark) ? 0 : RADIUS * 0.7;
    places.push([
      inside(box.x + box.width * x - aside, edge.x, edge.width),
      inside(box.y + box.height * y - aside / 2, edge.y, edge.height),
    ]);
  }
  await page.evaluate(
    ({ places, radius }) => {
      const layer = document.createElement("div");
      layer.id = "marks";
      // A popover stands above everything, dialogs included.
      layer.popover = "manual";
      layer.style.cssText =
        "position:fixed;inset:0;margin:0;padding:0;border:0;background:none;overflow:visible;pointer-events:none";
      for (const [index, [x, y]] of places.entries()) {
        const mark = document.createElement("span");
        mark.textContent = String(index + 1);
        mark.style.cssText = `position:absolute;left:${x - radius}px;top:${y - radius}px;width:${radius * 2}px;height:${radius * 2}px;border-radius:50%;background:#d6246e;color:#fff;font:700 13px/${radius * 2}px system-ui,sans-serif;text-align:center;box-shadow:0 0 0 2px #fff,0 1px 4px rgb(0 0 0/.4)`;
        layer.append(mark);
      }
      document.body.append(layer);
      layer.showPopover();
    },
    { places, radius: RADIUS },
  );
  return () => page.evaluate(() => document.getElementById("marks")?.remove());
}
