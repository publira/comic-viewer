import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import {
  expectPageLoaded,
  expectViewMode,
  revealReaderControl,
} from "#helpers/reader";
import { currentPageSet, viewport } from "#helpers/selectors";

const controlsDemo = "/features/controls";

/** Opens the controls demo with its pages at their actual size. */
const openAtActualSize = async (page: Page, viewMode: "single" | "double") => {
  await page.setViewportSize({ height: 936, width: 1363 });
  await page.goto(controlsDemo);
  await expectViewMode(page, "double");

  if (viewMode === "single") {
    const viewModeToggle = await revealReaderControl(page, "Double-page view");
    await viewModeToggle.click();
    await expectViewMode(page, "single");
  }

  const actualSize = await revealReaderControl(page, "Actual size");
  await actualSize.click();

  const canvases = page.locator(`${currentPageSet} canvas`);
  await expect(canvases).toHaveCount(viewMode === "double" ? 2 : 1);
  await expectPageLoaded(canvases.first());
  await expectPageLoaded(canvases.last());
};

/** Drags the spread by far more than it can travel. */
const dragToLimit = async (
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
const getHiddenEdges = async (page: Page) => {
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

for (const viewMode of ["single", "double"] as const) {
  test(`pans an actual-size ${viewMode} view to each edge of its pages`, async ({
    page,
  }) => {
    await openAtActualSize(page, viewMode);

    const resting = await getHiddenEdges(page);

    expect(resting.top).toBeGreaterThan(0);

    await dragToLimit(page, 1, 1);
    await expect
      .poll(() => getHiddenEdges(page))
      .toMatchObject({ left: Math.min(0, resting.left), top: 0 });

    await dragToLimit(page, -1, -1);
    await expect
      .poll(() => getHiddenEdges(page))
      .toMatchObject({ bottom: 0, right: Math.min(0, resting.right) });
  });
}

test("keeps the edges of a panned spread at the viewport after a resize", async ({
  page,
}) => {
  await openAtActualSize(page, "double");
  await dragToLimit(page, 1, 1);
  await expect
    .poll(() => getHiddenEdges(page))
    .toMatchObject({ left: 0, top: 0 });

  // A larger reader hides less of the spread, so the offset has to give way.
  await page.addStyleTag({
    content: `.pcv-root { width: 1300px !important; height: 900px !important; }`,
  });
  await expect
    .poll(() => getHiddenEdges(page))
    .toMatchObject({ left: 0, top: 0 });

  await dragToLimit(page, -1, -1);
  await expect
    .poll(() => getHiddenEdges(page))
    .toMatchObject({ bottom: 0, right: 0 });
});
