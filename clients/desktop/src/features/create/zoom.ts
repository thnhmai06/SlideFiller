/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: zoom.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/** 1 is the whole slide in its frame. */
export const FIT = 1;
export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 4;

export type Box = { left: number; top: number; width: number; height: number };

export const clampZoom = (zoom: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));

/** One press of a button or key: 25 % of the fitted slide. */
export const stepZoom = (zoom: number, steps: number) => clampZoom(Math.round((zoom + steps * 0.25) * 100) / 100);

/** The least a mouse sends for one notch: 40 in WebKitGTK, 100 or more elsewhere. A touchpad sends less, many times. */
const NOTCH = 30;

/**
 * The zoom after a wheel event: 25 % for each notch, while a pinch, which browsers send as small turns with Ctrl, scales
 * freely. `turned` is what a touchpad has gathered towards the next notch.
 */
export function turnZoom(
  zoom: number,
  turned: number,
  { deltaY, deltaMode, ctrlKey }: Pick<WheelEvent, "deltaY" | "deltaMode" | "ctrlKey">,
): { zoom: number; turned: number } {
  const pixels = deltaMode === 1 ? deltaY * 16 : deltaY;
  if (ctrlKey && Math.abs(pixels) < NOTCH) return { zoom: clampZoom(zoom * Math.exp(-pixels * 0.01)), turned: 0 };
  const gathered = pixels * turned < 0 ? pixels : turned + pixels;
  if (Math.abs(gathered) < NOTCH) return { zoom, turned: gathered };
  return { zoom: stepZoom(zoom, gathered < 0 ? 1 : -1), turned: 0 };
}

/** Where one side begins: centred while it fits, else with no gap at either end, as far as a view can scroll. */
const settled = (start: number, size: number, from: number, room: number) =>
  size <= room ? from + (room - size) / 2 : Math.max(from + room - size, Math.min(from, start));

/** The box of the slide scaled by `factor` around the point `at`, which stays where it is as long as the view allows. */
export function zoomBox(box: Box, view: Box, at: { x: number; y: number }, factor: number): Box {
  const width = box.width * factor;
  const height = box.height * factor;
  return {
    width,
    height,
    left: settled(at.x - (at.x - box.left) * factor, width, view.left, view.width),
    top: settled(at.y - (at.y - box.top) * factor, height, view.top, view.height),
  };
}
