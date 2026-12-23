import type { Page } from "@playwright/test";

import { currentPageSet, viewport } from "#helpers/selectors";

/** Drags the spread by far more than it can travel. */
export const dragToLimit = async (
  page: Page,
  directionX: number,
  directionY: number
) => {
  // Reaching for the toolbar may have scrolled the reader out of the window.
  await page.locator(viewport).scrollIntoViewIfNeeded();

  const box = await page.locator(viewport).boundingBox();

  if (box === null) {
    throw new Error("The viewport was not laid out.");
  }

  const centreX = box.x + box.width / 2;
  const centreY = box.y + box.height / 2;

  await page.mouse.move(centreX, centreY);
  await page.mouse.down();
  await page.mouse.move(
    centreX + directionX * 3000,
    centreY + directionY * 3000,
    { steps: 5 }
  );
  await page.mouse.up();
};

/** Rounds to a pixel, where adding 0 turns a rounded -0 into 0. */
const roundEdge = (value: number) => Math.round(value) + 0;

/**
 * Measures how far each edge of the pages lies outside the viewport. An edge
 * resting inside it is negative.
 */
export const getHiddenEdges = async (page: Page) => {
  const edges = await page
    .locator(viewport)
    .evaluate((element, pageSetSelector) => {
      const outer = element.getBoundingClientRect();

      const rects = [
        ...element.querySelectorAll(`${pageSetSelector} canvas`),
      ].map((canvas) => canvas.getBoundingClientRect());

      return {
        bottom: Math.max(...rects.map((rect) => rect.bottom)) - outer.bottom,
        left: outer.left - Math.min(...rects.map((rect) => rect.left)),
        right: Math.max(...rects.map((rect) => rect.right)) - outer.right,
        top: outer.top - Math.min(...rects.map((rect) => rect.top)),
      };
    }, currentPageSet);

  return {
    bottom: roundEdge(edges.bottom),
    left: roundEdge(edges.left),
    right: roundEdge(edges.right),
    top: roundEdge(edges.top),
  };
};
