import { describe, expect, test } from "vitest";
import { clampZoom, stepZoom, wheelFactor, zoomBox } from "./zoom";

const view = { left: 0, top: 0, width: 800, height: 450 };
const wheel = (deltaY: number, ctrlKey = false, deltaMode = 0) => wheelFactor({ deltaY, ctrlKey, deltaMode });

describe("zoom", () => {
  test("stepZoom_pressed_goesBy25PercentBetweenFitAnd400", () => {
    expect([stepZoom(1, 1), stepZoom(1, -1), stepZoom(3.9, 1), stepZoom(1.37, 1)]).toEqual([1.25, 1, 4, 1.62]);
    expect([clampZoom(0.2), clampZoom(9)]).toEqual([1, 4]);
  });

  test("wheelFactor_wheelAndPinch_growsUpwardsAndIsBounded", () => {
    expect(wheel(-100)).toBeCloseTo(Math.exp(0.2));
    expect(wheel(100)).toBeCloseTo(Math.exp(-0.2));
    expect(wheel(-5, true)).toBeCloseTo(Math.exp(0.05));
    expect(wheel(-10000)).toBeCloseTo(Math.exp(0.25));
    expect(wheel(-3, false, 1)).toBeCloseTo(Math.exp(0.096));
  });

  test("zoomBox_aroundPointer_keepsThePointUnderIt", () => {
    const box = zoomBox(view, view, { x: 200, y: 100 }, 2);
    // A quarter of the way across before, and still under the pointer.
    expect((200 - box.left) / box.width).toBeCloseTo(0.25);
    expect((100 - box.top) / box.height).toBeCloseTo(100 / 450);
  });

  test("zoomBox_backToFit_centresWhatFits", () => {
    const wide = { left: 0, top: 0, width: 800, height: 600 };
    const big = { left: -700, top: -300, width: 1600, height: 900 };
    expect(zoomBox(big, wide, { x: 790, y: 10 }, 0.5)).toEqual({ left: 0, top: 75, width: 800, height: 450 });
  });
});
