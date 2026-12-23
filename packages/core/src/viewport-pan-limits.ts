/** The pan offsets that keep a spread within reach, on each axis. */
export interface PanLimits {
  maxX: number;
  maxY: number;
  minX: number;
  minY: number;
}

interface PanOffset {
  panX: number;
  panY: number;
}

interface Bounds {
  bottom: number;
  left: number;
  right: number;
  top: number;
}

const NO_PAN: PanLimits = { maxX: 0, maxY: 0, minX: 0, minY: 0 };

const PAGE_CANVAS_SELECTOR = ".pcv-page-canvas";

const clipsOverflow = (element: Element): boolean => {
  const { overflowX, overflowY } = getComputedStyle(element);

  return [overflowX, overflowY].some(
    (overflow) => overflow !== "" && overflow !== "visible"
  );
};

/** Whether `target` lies in an element of the viewport that scrolls by itself. */
export const isInsideScroller = (
  target: EventTarget | null,
  viewport: Element
): boolean => {
  let element = target instanceof Element ? target : null;

  while (element !== null && element !== viewport) {
    if (
      element.scrollHeight > element.clientHeight &&
      ["auto", "scroll"].includes(getComputedStyle(element).overflowY)
    ) {
      return true;
    }

    element = element.parentElement;
  }

  return false;
};

/** Collects the boxes a page draws, on screen as they are now. */
const collectPageRects = (element: Element): DOMRect[] => {
  const rect = element.getBoundingClientRect();

  if (element.childElementCount === 0 || clipsOverflow(element)) {
    return rect.width > 0 && rect.height > 0 ? [rect] : [];
  }

  const childRects = [...element.children].flatMap(collectPageRects);

  // A box around a canvas only places it, and may be larger than the image.
  return element.querySelector(PAGE_CANVAS_SELECTOR) === null
    ? [rect, ...childRects]
    : childRects;
};

/**
 * Measures the pages of a spread from its centre, at a scale of 1. Both the
 * pages and the centre move with the pan, so the pan in effect cancels out.
 */
const getPageBounds = (pageSet: HTMLElement): Bounds | null => {
  const rects = [...pageSet.children].flatMap(collectPageRects);

  if (rects.length === 0) {
    return null;
  }

  const pageSetRect = pageSet.getBoundingClientRect();
  const centerX = pageSetRect.left + pageSetRect.width / 2;
  const centerY = pageSetRect.top + pageSetRect.height / 2;

  const renderedScale =
    pageSet.offsetWidth > 0 ? pageSetRect.width / pageSet.offsetWidth : 1;

  if (renderedScale === 0) {
    return null;
  }

  return {
    bottom:
      (Math.max(...rects.map((rect) => rect.bottom)) - centerY) / renderedScale,
    left:
      (Math.min(...rects.map((rect) => rect.left)) - centerX) / renderedScale,
    right:
      (Math.max(...rects.map((rect) => rect.right)) - centerX) / renderedScale,
    top: (Math.min(...rects.map((rect) => rect.top)) - centerY) / renderedScale,
  };
};

/**
 * Returns how far the spread can be panned at `scale` for each edge of its
 * pages to reach the edge of the viewport. An edge already in view allows no
 * travel, so an axis on which the pages fit stays at rest.
 */
export const getViewportPanLimits = (
  viewport: HTMLElement | null,
  scale: number
): PanLimits => {
  const pageSet = viewport?.querySelector<HTMLElement>(
    '.pcv-viewport-page-set[data-rail-slot="current"]'
  );

  if (viewport === null || pageSet === null || pageSet === undefined) {
    return NO_PAN;
  }

  const bounds = getPageBounds(pageSet);

  if (bounds === null) {
    return NO_PAN;
  }

  const halfWidth = viewport.clientWidth / 2;
  const halfHeight = viewport.clientHeight / 2;

  return {
    maxX: Math.max(0, -halfWidth - bounds.left * scale),
    maxY: Math.max(0, -halfHeight - bounds.top * scale),
    minX: Math.min(0, halfWidth - bounds.right * scale),
    minY: Math.min(0, halfHeight - bounds.bottom * scale),
  };
};

/** Whether the pages reach past the viewport vertically by a visible amount. */
export const hasVerticalTravel = ({ maxY, minY }: PanLimits): boolean =>
  maxY - minY >= 1;

/** Holds a pan offset within `limits`. */
export const clampPan = (
  x: number,
  y: number,
  limits: PanLimits
): PanOffset => ({
  panX: Math.max(limits.minX, Math.min(limits.maxX, x)),
  panY: Math.max(limits.minY, Math.min(limits.maxY, y)),
});
