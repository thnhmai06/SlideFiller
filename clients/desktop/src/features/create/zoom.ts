/** 1 is the whole slide in its frame. */
export const FIT = 1;
export const MAX_ZOOM = 4;
export const ZOOM_CHOICES = [FIT, 1.5, 2, 3, MAX_ZOOM];

export type Box = { left: number; top: number; width: number; height: number };

export const clampZoom = (zoom: number) => Math.min(MAX_ZOOM, Math.max(FIT, zoom));

/** One press of a button or key: 25 % of the fitted slide. */
export const stepZoom = (zoom: number, steps: number) => clampZoom(Math.round((zoom + steps * 0.25) * 100) / 100);

/** How much one turn of the wheel, or one pinch (which browsers send with Ctrl), scales the slide. */
export function wheelFactor({ deltaY, deltaMode, ctrlKey }: Pick<WheelEvent, "deltaY" | "deltaMode" | "ctrlKey">) {
  const pixels = deltaMode === 1 ? deltaY * 16 : deltaY;
  return Math.exp(-Math.max(-0.25, Math.min(0.25, pixels * (ctrlKey ? 0.01 : 0.002))));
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
