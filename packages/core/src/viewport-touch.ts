import type { ZoomFocalPoint } from "./viewer-zoom";

interface TouchPoint {
  clientX: number;
  clientY: number;
}

/** The subset of a TouchList that the viewport gestures read. */
export interface TouchInput {
  readonly [index: number]: TouchPoint | undefined;
  item?: (index: number) => TouchPoint | null;
}

export const getFirstTouch = (touches: TouchInput): TouchPoint | null =>
  touches.item?.(0) ?? touches[0] ?? null;

export const getTouchPair = (
  touches: TouchInput
): [TouchPoint, TouchPoint] | null => {
  const first = getFirstTouch(touches);
  const second = touches.item?.(1) ?? touches[1] ?? null;

  return first === null || second === null ? null : [first, second];
};

const DRAG_AXIS_DISTANCE_PX = 6;

/** The axis a drag follows, or `null` until it has moved far enough to tell. */
export const getDragAxis = (
  deltaX: number,
  deltaY: number
): "x" | "y" | null => {
  if (Math.hypot(deltaX, deltaY) < DRAG_AXIS_DISTANCE_PX) {
    return null;
  }

  return Math.abs(deltaY) > Math.abs(deltaX) ? "y" : "x";
};

export const getTouchDistance = (
  first: TouchPoint,
  second: TouchPoint
): number =>
  Math.hypot(second.clientX - first.clientX, second.clientY - first.clientY);

export const getTouchCenter = (
  first: TouchPoint,
  second: TouchPoint
): ZoomFocalPoint => ({
  x: (first.clientX + second.clientX) / 2,
  y: (first.clientY + second.clientY) / 2,
});
