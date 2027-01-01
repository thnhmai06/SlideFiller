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

import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { Page } from "../../../clients/desktop/e2e/test";
import { DENSITY, HEIGHT, ON_SCREEN, WIDTH } from "./camera";

type Locator = ReturnType<Page["locator"]>;

const run = promisify(execFile);
/** Moves and presses the pointer of the screen, as a mouse does. */
const mouse = (...does: (string | number)[]) => run("xdotool", does.map(String), { env: ON_SCREEN });
/** Twice for every frame, so none is without a step. */
const STEP = 8;
/** Gentle at both ends. A steeper curve crosses the window in a few frames and looks like a jump. */
const ease = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;

/** Uses the app like a person with a mouse: with the real pointer of the screen, never with events of the browser. */
export class Hand {
  private x = 760;
  private y = 420;

  constructor(private readonly page: Page) {}

  /** Puts the pointer into the window. */
  show = () => mouse("mousemove", this.x * DENSITY, this.y * DENSITY);

  /** Puts it into the corner, where nothing reacts to it. */
  async hide() {
    this.x = this.y = 0;
    await this.show();
  }

  rest = (ms: number) => this.page.waitForTimeout(ms);

  /**
   * Where `target` is once it stands still: the app unfolds and scrolls what it opens. With `at`, given as fractions of
   * its box, also once nothing lies over that place. The page looks at every frame, which is quicker than asking it.
   */
  private async settled(target: Locator, at?: [number, number]) {
    const box = await target.evaluate(
      (node, at) =>
        new Promise<{ x: number; y: number; width: number; height: number } | null>((done) => {
          let last = "";
          let still = 0;
          const end = performance.now() + 8_000;
          const look = () => {
            const { x, y, width, height } = node.getBoundingClientRect();
            const now = `${x} ${y} ${width} ${height}`;
            still = now === last ? still + 1 : 0;
            last = now;
            const over = at ? document.elementFromPoint(x + width * at[0], y + height * at[1]) : null;
            const free =
              !at || (!node.matches(":disabled") && (node.contains(over) || over?.closest("label")?.contains(node)));
            if (still >= 3 && width && free) done({ x, y, width, height });
            else if (performance.now() > end) done(null);
            else requestAnimationFrame(look);
          };
          look();
        }),
      at,
    );
    if (!box) throw new Error(`Not on the screen, or covered: ${target}`);
    return box;
  }

  /** Goes to a place in `target`, given as fractions of its box, slightly in an arc. `free`: nothing may lie over it. */
  async point(target: Locator, at: [number, number] = [0.5, 0.5], free = false) {
    const place = async () => {
      const box = await this.settled(target, free ? at : undefined);
      return [box.x + box.width * at[0], box.y + box.height * at[1]] as const;
    };
    // Again when it moved while the pointer was on its way.
    for (let to = await place(); to[0] !== this.x || to[1] !== this.y; to = await place()) await this.glide(...to);
  }

  async click(target: Locator, at?: [number, number]) {
    // The footer of the New tab lies over the lowest part of the window.
    const box = await this.settled(target);
    if (box.y + box.height > 640) await this.bring(target, 480);
    await this.point(target, at, true);
    await mouse("mousedown", 1, "sleep", 0.05, "mouseup", 1);
    await this.rest(60);
  }

  async drag(from: Locator, to: Locator, at: [number, number]) {
    await this.point(from);
    await this.rest(60);
    await mouse("mousedown", 1);
    await this.rest(80);
    // Once: what it is dragged over makes room.
    const box = await this.settled(to);
    await this.glide(box.x + box.width * at[0], box.y + box.height * at[1]);
    await this.rest(120);
    await mouse("mouseup", 1);
    await this.rest(120);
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
    const scroller = await target.evaluateHandle(
      (node, what) => (what === "page" ? node.closest(".kit-page") : node),
      what,
    );
    // In the page itself: from here the steps would not fall together with its frames.
    await scroller.evaluate(
      (node, { distance, ms }) =>
        new Promise<void>((done) => {
          // The footer and the top bar never move.
          if (!node) return done();
          const from = node.scrollTop;
          const start = performance.now();
          const step = (now: number) => {
            const t = Math.min(1, Math.max(0, (now - start) / ms));
            node.scrollTo({ top: from + (distance * (1 - Math.cos(Math.PI * t))) / 2, behavior: "instant" });
            if (t < 1) requestAnimationFrame(step);
            else done();
          };
          requestAnimationFrame(step);
        }),
      { distance, ms: Math.min(600, 200 + Math.abs(distance) * 0.45) },
    );
    await this.rest(60);
  }

  private async glide(x: number, y: number) {
    if (x < 0 || y < 0 || x > WIDTH / DENSITY || y > HEIGHT / DENSITY) throw new Error(`Off the screen: ${x}, ${y}`);
    const from = { x: this.x, y: this.y };
    const distance = Math.hypot(x - from.x, y - from.y);
    const arc = Math.min(28, distance * 0.06);
    const steps = Math.ceil(Math.min(450, 130 + distance * 0.4) / STEP);
    const way = Array.from({ length: steps }, (_, index) => {
      const part = ease((index + 1) / steps);
      const bend = (Math.sin(Math.PI * part) * arc) / (distance || 1);
      const to = [
        from.x + (x - from.x) * part + (y - from.y) * bend,
        from.y + (y - from.y) * part - (x - from.x) * bend,
      ];
      return ["mousemove", ...to.map((place) => Math.round(place * DENSITY)), "sleep", STEP / 1000];
    });
    await mouse(...way.flat());
    this.x = x;
    this.y = y;
  }
}
