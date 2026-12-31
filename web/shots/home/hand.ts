import type { Page } from "../../../clients/desktop/e2e/test";
import { PACE } from "./camera";

type Locator = ReturnType<Page["locator"]>;

const FRAME = 1000 / 60;
/** Gentle at both ends. A steeper curve crosses the window in a few frames and looks like a jump. */
const ease = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;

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

  /** Waits `ms` milliseconds of the film. */
  rest = (ms: number) => this.page.waitForTimeout(ms * PACE);

  /** Where `target` is once it stands still: the app unfolds and scrolls what it opens. */
  private async settled(target: Locator) {
    let last = await target.boundingBox();
    for (;;) {
      await this.page.waitForTimeout(50);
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
    await this.rest(50);
    await this.page.mouse.down();
    await this.rest(50);
    await this.page.mouse.up();
    await this.rest(60);
  }

  async drag(from: Locator, to: Locator, at: [number, number]) {
    await this.point(from);
    await this.rest(60);
    await this.page.mouse.down();
    await this.rest(80);
    // Once: what it is dragged over makes room.
    const box = await this.settled(to);
    await this.glide(box.x + box.width * at[0], box.y + box.height * at[1]);
    await this.rest(120);
    await this.page.mouse.up();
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
    const from = await scroller.evaluate((node) => node?.scrollTop);
    // The footer and the top bar never move.
    if (from === undefined) return;
    await this.over(Math.min(600, 200 + Math.abs(distance) * 0.45), (part) =>
      scroller.evaluate((node, top) => node?.scrollTo({ top, behavior: "instant" }), from + distance * part),
    );
    await this.rest(60);
  }

  /** Calls `move` with how far along it is, from 0 to 1, for `ms` milliseconds of the film. */
  private async over(ms: number, move: (part: number) => Promise<void>) {
    const start = performance.now();
    for (let t = 0; t < 1; ) {
      t = Math.min(1, (performance.now() - start) / (ms * PACE));
      await move(ease(t));
      await this.page.waitForTimeout(FRAME / 2);
    }
  }

  private async glide(x: number, y: number) {
    const from = { x: this.x, y: this.y };
    const distance = Math.hypot(x - from.x, y - from.y);
    const arc = Math.min(28, distance * 0.06);
    await this.over(Math.min(450, 130 + distance * 0.4), (part) => {
      const bend = (Math.sin(Math.PI * part) * arc) / (distance || 1);
      return this.page.mouse.move(
        from.x + (x - from.x) * part + (y - from.y) * bend,
        from.y + (y - from.y) * part - (x - from.x) * bend,
      );
    });
    this.x = x;
    this.y = y;
  }
}
