import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { RefObject } from "react";

import type { PageFitMode, ViewMode } from "./viewer-context";
import {
  MAX_ZOOM_SCALE,
  MIN_ZOOM_SCALE,
  RESTING_VIEWPORT_ZOOM,
  getViewportZoomKey,
  useViewportZoomStore,
} from "./viewer-zoom";
import type { ZoomFocalPoint } from "./viewer-zoom";
import {
  clampPan,
  getViewportPanLimits,
  hasVerticalTravel,
  isInsideScroller,
} from "./viewport-pan-limits";
import {
  getDragAxis,
  getTouchCenter,
  getTouchDistance,
  getTouchPair,
} from "./viewport-touch";
import type { TouchInput } from "./viewport-touch";

const DOUBLE_TAP_DELAY_MS = 300;
const DOUBLE_TAP_DISTANCE_PX = 24;
const WHEEL_LINE_HEIGHT_PX = 16;

const getWheelDistance = (event: WheelEvent, pageHeight: number): number => {
  switch (event.deltaMode) {
    case WheelEvent.DOM_DELTA_LINE: {
      return event.deltaY * WHEEL_LINE_HEIGHT_PX;
    }

    case WheelEvent.DOM_DELTA_PAGE: {
      return event.deltaY * pageHeight;
    }

    default: {
      return event.deltaY;
    }
  }
};

/**
 * The axis a pan follows: both at once on a freely pannable page, otherwise the
 * one its drag set out along, or `null` before it has.
 */
type PanAxis = "both" | "x" | "y" | null;

interface UseViewportZoomOptions {
  containerRef: RefObject<HTMLDivElement | null>;
  currentIndex: number;
  /** The spread in the current slot of the rail, which a turn moves away. */
  displayedIndex: number;
  isDoubleTapEnabled: boolean;
  pageFitMode: PageFitMode;
  setPageFitMode: (mode: PageFitMode) => void;
  viewMode: ViewMode;
}

export interface UseViewportZoomResult {
  activePan: { x: number; y: number };
  activeZoom: { scale: number };
  beginPan: (
    pointerId: number | "touch",
    clientX: number,
    clientY: number
  ) => void;
  beginPinch: (touches: TouchInput) => boolean;
  didPanRef: RefObject<boolean>;
  endPan: (pointerId: number | "touch") => void;
  endPinch: () => void;
  getPanAxis: () => PanAxis;
  /** Whether a drag in any direction pans, leaving none to turn the page. */
  isPannable: boolean;
  isPanning: boolean;
  isPinching: () => boolean;
  /**
   * Whether a page fitted to the width is taller than the viewport, so that a
   * vertical drag pans it while a horizontal one still turns the page.
   */
  isVerticallyPannable: boolean;
  movePan: (
    pointerId: number | "touch",
    clientX: number,
    clientY: number
  ) => boolean;
  movePinch: (touches: TouchInput) => boolean;
  registerTap: (clientX: number, clientY: number) => void;
}

/**
 * Drives the pan offset and zoom scale of the current spread through the
 * pointer, pinch, and double-tap gestures that change them, and applies the
 * programmatic zoom of `setZoomScale` against the same bounds. The two values
 * are held by the viewer provider, which exposes the scale to consumers, and
 * are scoped to a pan key so that turning the page or changing the fit mode
 * restores the resting position.
 */
export const useViewportZoom = ({
  containerRef,
  currentIndex,
  displayedIndex,
  isDoubleTapEnabled,
  pageFitMode,
  setPageFitMode,
  viewMode,
}: UseViewportZoomOptions): UseViewportZoomResult => {
  const panStateRef = useRef<{
    axis: PanAxis;
    pointerId: number | "touch" | null;
    startPanX: number;
    startPanY: number;
    startX: number;
    startY: number;
  }>({
    axis: null,
    pointerId: null,
    startPanX: 0,
    startPanY: 0,
    startX: 0,
    startY: 0,
  });

  const didPanRef = useRef(false);

  const pinchStateRef = useRef<{
    startCenterX: number;
    startCenterY: number;
    startDistance: number;
    startPanX: number;
    startPanY: number;
    startScale: number;
  } | null>(null);

  const lastTapRef = useRef<{
    key: string;
    time: number;
    x: number;
    y: number;
  } | null>(null);

  const [panningKey, setPanningKey] = useState<string | null>(null);
  const { setZoom, zoom, zoomToRef } = useViewportZoomStore();
  const panKey = getViewportZoomKey(currentIndex, pageFitMode);
  const isCurrentZoom = zoom.key === panKey;

  // A turn leaves the spread sliding away where it was panned to.
  const isDisplayedZoom =
    zoom.key === getViewportZoomKey(displayedIndex, pageFitMode);

  const activePan = isDisplayedZoom
    ? { x: zoom.panX, y: zoom.panY }
    : { x: 0, y: 0 };

  const activeZoom = { scale: isDisplayedZoom ? zoom.scale : 1 };
  const currentScale = isCurrentZoom ? zoom.scale : 1;
  // Actual-size can exceed the viewport. A pinch may also zoom any fit mode
  // beyond its initial size. Fit-to-width remains swipeable after a double tap.
  const isPannable = pageFitMode === "actual" || currentScale > 1;
  const [hasVerticalOverflow, setHasVerticalOverflow] = useState(false);
  const isVerticallyPannable = pageFitMode === "width" && hasVerticalOverflow;

  const getPanLimits = useCallback(
    (scale: number) => getViewportPanLimits(containerRef.current, scale),
    [containerRef]
  );

  // The pan offset and the scale are written together, because the limits the
  // offset is held within are the ones the scale it is applied with gives it.
  const updateZoom = useCallback(
    (x: number, y: number, scale: number): void => {
      setZoom({
        key: panKey,
        ...clampPan(x, y, getPanLimits(scale)),
        scale,
      });
    },
    [getPanLimits, panKey, setZoom]
  );

  // The point under the focal point stays put, so the offset from it scales
  // with the zoom. The limits depend on the target scale alone.
  const zoomTo = useCallback(
    (scale: number, focalPoint?: ZoomFocalPoint): void => {
      const viewport = containerRef.current;

      if (viewport === null) {
        return;
      }

      const rect = viewport.getBoundingClientRect();

      const focusX =
        focalPoint === undefined
          ? 0
          : focalPoint.x - rect.left - rect.width / 2;

      const focusY =
        focalPoint === undefined
          ? 0
          : focalPoint.y - rect.top - rect.height / 2;

      const limits = getPanLimits(scale);
      setZoom((current) => {
        const base = current.key === panKey ? current : RESTING_VIEWPORT_ZOOM;
        const ratio = scale / base.scale;

        return {
          key: panKey,
          ...clampPan(
            focusX - (focusX - base.panX) * ratio,
            focusY - (focusY - base.panY) * ratio,
            limits
          ),
          scale,
        };
      });
    },
    [containerRef, getPanLimits, panKey, setZoom]
  );

  useEffect(() => {
    zoomToRef.current = zoomTo;

    return () => {
      zoomToRef.current = null;
    };
  }, [zoomTo, zoomToRef]);

  // A resize or another view mode moves the edges of the pages, which can
  // leave the offset beyond the limits it was held within.
  useLayoutEffect(() => {
    const viewport = containerRef.current;

    if (viewport === null) {
      return;
    }

    const holdPan = (): void => {
      setZoom((current) => {
        if (
          current.key !== panKey ||
          (current.panX === 0 && current.panY === 0)
        ) {
          return current;
        }

        const { panX, panY } = clampPan(
          current.panX,
          current.panY,
          getPanLimits(current.scale)
        );

        return panX === current.panX && panY === current.panY
          ? current
          : { ...current, panX, panY };
      });
    };

    holdPan();

    const observer = new ResizeObserver(holdPan);
    observer.observe(viewport);

    return () => {
      observer.disconnect();
    };
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- The view mode is read from the layout it leaves, not from the variable.
  }, [containerRef, getPanLimits, panKey, setZoom, viewMode]);

  const measureOverflow = useCallback((): void => {
    // oxlint-disable-next-line react/set-state-in-effect -- The overflow is only known once the pages are laid out.
    setHasVerticalOverflow(
      pageFitMode === "width" && hasVerticalTravel(getPanLimits(currentScale))
    );
  }, [currentScale, getPanLimits, pageFitMode]);

  // Page turns and image loads both render the viewport again, and either can
  // change how tall the pages are.
  useLayoutEffect(measureOverflow);

  useEffect(() => {
    const viewport = containerRef.current;

    if (viewport === null) {
      return;
    }

    const observer = new ResizeObserver(measureOverflow);
    observer.observe(viewport);
    // An image of a custom page loads without rendering the viewport, and its
    // load event only reaches the viewport while capturing.
    viewport.addEventListener("load", measureOverflow, true);

    return () => {
      observer.disconnect();
      viewport.removeEventListener("load", measureOverflow, true);
    };
  }, [containerRef, measureOverflow]);

  // React listens for wheel events passively, which cannot hold the document.
  useEffect(() => {
    const viewport = containerRef.current;

    if (viewport === null || !isVerticallyPannable) {
      return;
    }

    const onWheel = (event: WheelEvent): void => {
      const isVerticalScroll =
        !event.ctrlKey && Math.abs(event.deltaY) > Math.abs(event.deltaX);

      if (
        event.defaultPrevented ||
        !isVerticalScroll ||
        currentIndex !== displayedIndex ||
        isInsideScroller(event.target, viewport)
      ) {
        return;
      }

      const limits = getPanLimits(currentScale);
      const distance = getWheelDistance(event, viewport.clientHeight);

      // At the edge of the page the wheel goes on to scroll the document.
      if (
        clampPan(activePan.x, activePan.y - distance, limits).panY ===
        activePan.y
      ) {
        return;
      }

      event.preventDefault();
      setZoom((current) => {
        const base = current.key === panKey ? current : RESTING_VIEWPORT_ZOOM;

        return {
          ...clampPan(base.panX, base.panY - distance, limits),
          key: panKey,
          scale: base.scale,
        };
      });
    };

    // oxlint-disable-next-line github/require-passive-events -- Panning has to keep the document from scrolling.
    viewport.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      viewport.removeEventListener("wheel", onWheel);
    };
  }, [
    activePan.x,
    activePan.y,
    containerRef,
    currentIndex,
    currentScale,
    displayedIndex,
    getPanLimits,
    isVerticallyPannable,
    panKey,
    setZoom,
  ]);

  const beginPan = useCallback(
    (pointerId: number | "touch", clientX: number, clientY: number): void => {
      if (
        !(isPannable || isVerticallyPannable) ||
        panStateRef.current.pointerId !== null
      ) {
        return;
      }

      didPanRef.current = false;
      panStateRef.current = {
        pointerId,
        axis: isPannable ? "both" : null,
        startPanX: activePan.x,
        startPanY: activePan.y,
        startX: clientX,
        startY: clientY,
      };

      if (isPannable) {
        setPanningKey(panKey);
      }
    },
    [activePan.x, activePan.y, isPannable, isVerticallyPannable, panKey]
  );

  const movePan = useCallback(
    (
      pointerId: number | "touch",
      clientX: number,
      clientY: number
    ): boolean => {
      const panState = panStateRef.current;

      if (panState.pointerId !== pointerId) {
        return false;
      }

      const deltaX = clientX - panState.startX;
      const deltaY = clientY - panState.startY;

      if (panState.axis === null) {
        panState.axis = getDragAxis(deltaX, deltaY);

        if (panState.axis === "y") {
          setPanningKey(panKey);
        }
      }

      if (panState.axis === null || panState.axis === "x") {
        return false;
      }

      if (Math.abs(deltaX) > 2 || Math.abs(deltaY) > 2) {
        didPanRef.current = true;
      }

      updateZoom(
        panState.startPanX + (panState.axis === "both" ? deltaX : 0),
        panState.startPanY + deltaY,
        currentScale
      );

      return true;
    },
    [currentScale, panKey, updateZoom]
  );

  const endPan = useCallback((pointerId: number | "touch"): void => {
    if (panStateRef.current.pointerId !== pointerId) {
      return;
    }

    panStateRef.current.pointerId = null;
    setPanningKey(null);
  }, []);

  const resetToFitWidth = useCallback((): void => {
    didPanRef.current = true;
    pinchStateRef.current = null;
    setPageFitMode("width");
    setPanningKey(null);
    setZoom(RESTING_VIEWPORT_ZOOM);
  }, [setPageFitMode, setZoom]);

  const registerTap = useCallback(
    (clientX: number, clientY: number): void => {
      if (!isDoubleTapEnabled) {
        return;
      }

      const now = Date.now();
      const previousTap = lastTapRef.current;

      if (
        previousTap !== null &&
        previousTap.key === panKey &&
        now - previousTap.time <= DOUBLE_TAP_DELAY_MS &&
        Math.hypot(clientX - previousTap.x, clientY - previousTap.y) <=
          DOUBLE_TAP_DISTANCE_PX
      ) {
        lastTapRef.current = null;
        resetToFitWidth();

        return;
      }

      lastTapRef.current = { key: panKey, time: now, x: clientX, y: clientY };
    },
    [isDoubleTapEnabled, panKey, resetToFitWidth]
  );

  const beginPinch = useCallback(
    (touches: TouchInput): boolean => {
      const pair = getTouchPair(touches);

      if (pair === null) {
        return false;
      }

      const [first, second] = pair;
      const startDistance = getTouchDistance(first, second);

      if (startDistance === 0) {
        return false;
      }

      const center = getTouchCenter(first, second);
      didPanRef.current = false;
      pinchStateRef.current = {
        startCenterX: center.x,
        startCenterY: center.y,
        startPanX: activePan.x,
        startPanY: activePan.y,
        startScale: currentScale,
        startDistance,
      };
      panStateRef.current.pointerId = null;
      setPanningKey(panKey);

      return true;
    },
    [activePan.x, activePan.y, currentScale, panKey]
  );

  const movePinch = useCallback(
    (touches: TouchInput): boolean => {
      const pinchState = pinchStateRef.current;
      const pair = getTouchPair(touches);

      if (pinchState === null || pair === null) {
        return false;
      }

      const [first, second] = pair;
      const distance = getTouchDistance(first, second);
      const center = getTouchCenter(first, second);

      const scale = Math.max(
        MIN_ZOOM_SCALE,
        Math.min(
          MAX_ZOOM_SCALE,
          pinchState.startScale * (distance / pinchState.startDistance)
        )
      );

      if (
        Math.abs(center.x - pinchState.startCenterX) > 2 ||
        Math.abs(center.y - pinchState.startCenterY) > 2 ||
        Math.abs(scale - pinchState.startScale) > 0.01
      ) {
        didPanRef.current = true;
      }

      updateZoom(
        pinchState.startPanX + center.x - pinchState.startCenterX,
        pinchState.startPanY + center.y - pinchState.startCenterY,
        scale
      );

      return true;
    },
    [updateZoom]
  );

  const endPinch = useCallback((): void => {
    if (pinchStateRef.current === null) {
      return;
    }

    pinchStateRef.current = null;
    setPanningKey(null);
  }, []);

  const getPanAxis = useCallback(() => panStateRef.current.axis, []);

  const isPinching = useCallback(() => pinchStateRef.current !== null, []);

  return {
    isPanning: panningKey === panKey,
    activePan,
    activeZoom,
    beginPan,
    beginPinch,
    didPanRef,
    endPan,
    endPinch,
    getPanAxis,
    isPannable,
    isPinching,
    isVerticallyPannable,
    movePan,
    movePinch,
    registerTap,
  };
};
