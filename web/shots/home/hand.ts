/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: hand.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Page } from "../../../clients/desktop/e2e/test";

type Locator = ReturnType<Page["locator"]>;

const FRAME = 1000 / 60;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

/** Uses the app like a person with a mouse, and draws the pointer, which the browser leaves out of a film. */
export class Hand {
  private x = 760;
  private y = 420;

  constructor(private readonly page: Page) {}

  async show() {
    await this.page.evaluate(() => {
      const pointer = document.createElement("div");
      // A popover stands above everything, dialogs included.
      pointer.popover = "manual";
      pointer.style.cssText =
        "position:fixed;inset:0 auto auto 0;margin:0;padding:0;border:0;background:none;overflow:visible;pointer-events:none;will-change:transform";
      pointer.innerHTML =
        '<svg width="22" height="30" viewBox="0 0 22 30" style="display:block;filter:drop-shadow(0 1px 2px rgb(0 0 0/.35))"><path d="M2 1.5v22l5.2-4.9 3.5 8.3 4-1.7-3.5-8.1h7.3z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
      document.body.append(pointer);
      pointer.showPopover();
      const place = (event: MouseEvent) => {
        pointer.style.transform = `translate(${event.clientX - 2}px,${event.clientY - 1}px)`;
      };
      addEventListener("mousemove", place, true);
    });
    await this.page.mouse.move(this.x, this.y);
  }

  rest = (ms: number) => this.page.waitForTimeout(ms);

  /** Where `target` is once it stands still: the app unfolds and scrolls what it opens. */
  private async settled(target: Locator) {
    let last = await target.boundingBox();
    for (;;) {
      await this.rest(50);
      const box = await target.boundingBox();
      if (!box) throw new Error(`Not on the screen: ${target}`);
      if (last && box.x === last.x && box.y === last.y && box.height === last.height) return box;
      last = box;
    }
  }

  /** Goes to a place in `target`, given as fractions of its box, slightly in an arc. */
  async point(target: Locator, [fx, fy] = [0.5, 0.5]) {
    const place = async () => {
      const box = await this.settled(target);
      return [box.x + box.width * fx, box.y + box.height * fy] as const;
    };
    // Again when it moved while the pointer was on its way.
    for (let to = await place(); to[0] !== this.x || to[1] !== this.y; to = await place()) await this.glide(...to);
  }

  async click(target: Locator, at?: [number, number]) {
    // The footer of the New tab lies over the lowest part of the window.
    const box = await this.settled(target);
    if (box.y + box.height > 640) await this.bring(target, 480);
    // A click on a part that is still rolling open goes to what lies over it.
    await target.click({ trial: true });
    await this.point(target, at);
    await this.rest(100);
    await this.page.mouse.down();
    await this.rest(60);
    await this.page.mouse.up();
    await this.rest(160);
  }

  async drag(from: Locator, to: Locator, at: [number, number]) {
    await this.point(from);
    await this.rest(180);
    await this.page.mouse.down();
    await this.rest(160);
    // Once: what it is dragged over makes room.
    const box = await this.settled(to);
    await this.glide(box.x + box.width * at[0], box.y + box.height * at[1]);
    await this.rest(260);
    await this.page.mouse.up();
    await this.rest(300);
  }

  /** Scrolls the page until the top of `target` is `top` pixels below the top of the window. */
  async bring(target: Locator, top: number) {
    const box = await this.settled(target);
    await this.roll(target, box.y - top, "page");
  }

  /** Scrolls `list` until the top of `target` inside it is `top` pixels below the top of the window. */
  async scroll(list: Locator, target: Locator, top: number) {
    const box = await this.settled(target);
    await this.roll(list, box.y - top);
  }

  /** Scrolls the page, or the box that `target` is, by `distance` pixels. */
  async roll(target: Locator, distance: number, what: "page" | "box" = "box") {
    const time = Math.min(900, 300 + Math.abs(distance) * 0.7);
    await target.evaluate(
      (node, { distance, time, page }) =>
        new Promise<void>((done) => {
          const scroller = page ? node.closest(".kit-page") : node;
          // The footer and the top bar never move.
          if (!scroller) return done();
          const from = scroller.scrollTop;
          const start = performance.now();
          const step = (now: number) => {
            const t = Math.min(1, Math.max(0, (now - start) / time));
            scroller.scrollTo({ top: from + distance * (t * t * (3 - 2 * t)), behavior: "instant" });
            if (t < 1) requestAnimationFrame(step);
            else done();
          };
          requestAnimationFrame(step);
        }),
      { distance, time, page: what === "page" },
    );
    await this.rest(160);
  }

  private async glide(x: number, y: number) {
    const from = { x: this.x, y: this.y };
    const distance = Math.hypot(x - from.x, y - from.y);
    const time = Math.min(620, 200 + distance * 0.55);
    const arc = Math.min(28, distance * 0.06);
    const start = performance.now();
    for (let t = 0; t < 1; ) {
      t = Math.min(1, (performance.now() - start) / time);
      const part = ease(t);
      const bend = (Math.sin(Math.PI * part) * arc) / (distance || 1);
      await this.page.mouse.move(
        from.x + (x - from.x) * part + (y - from.y) * bend,
        from.y + (y - from.y) * part - (x - from.x) * bend,
      );
      await this.rest(FRAME / 2);
    }
    this.x = x;
    this.y = y;
  }
}
