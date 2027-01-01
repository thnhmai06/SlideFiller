/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: zoom.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { describe, expect, test } from "vitest";
import { clampZoom, stepZoom, turnZoom, zoomBox } from "./zoom";

const view = { left: 0, top: 0, width: 800, height: 450 };
const turn = (zoom: number, turned: number, deltaY: number, ctrlKey = false, deltaMode = 0) =>
  turnZoom(zoom, turned, { deltaY, ctrlKey, deltaMode });

describe("zoom", () => {
  test("stepZoom_pressed_goesBy25PercentBetween50And400", () => {
    expect([stepZoom(1, 1), stepZoom(1, -1), stepZoom(0.6, -1), stepZoom(3.9, 1), stepZoom(1.37, 1)]).toEqual([
      1.25, 0.75, 0.5, 4, 1.62,
    ]);
    expect([clampZoom(0.2), clampZoom(9)]).toEqual([0.5, 4]);
  });

  test("turnZoom_notch_goesBy25PercentWhateverItsSize", () => {
    for (const notch of [-40, -120, -10000]) expect(turn(1.37, 0, notch)).toEqual({ zoom: 1.62, turned: 0 });
    expect(turn(1, 0, -3, false, 1)).toEqual({ zoom: 1.25, turned: 0 });
    expect(turn(2, 0, 100)).toEqual({ zoom: 1.75, turned: 0 });
    expect(turn(2, 0, -120, true)).toEqual({ zoom: 2.25, turned: 0 });
  });

  test("turnZoom_touchpad_gathersSmallTurnsAndStartsAnewTheOtherWay", () => {
    expect(turn(1, 0, -20)).toEqual({ zoom: 1, turned: -20 });
    expect(turn(1, -20, -20)).toEqual({ zoom: 1.25, turned: 0 });
    expect(turn(2, -20, 20)).toEqual({ zoom: 2, turned: 20 });
  });

  test("turnZoom_pinch_scalesFreely", () => {
    expect(turn(2, 0, -5, true).zoom).toBeCloseTo(2 * Math.exp(0.05));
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
