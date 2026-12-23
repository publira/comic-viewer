import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { dragToLimit, getHiddenEdges } from "#helpers/panning";
import {
  expectPageLoaded,
  expectViewMode,
  revealReaderControl,
} from "#helpers/reader";
import { currentPageSet, pageStatus, viewport } from "#helpers/selectors";

const controlsDemo = "/features/controls";
const pannable = "data-pannable";
const firstPage = "Page 1 of 21";
const secondPage = "Page 2 of 21";

/** Opens a single page fitted to the width, taller than the reader. */
const openAtFitWidth = async (page: Page) => {
  await page.setViewportSize({ height: 936, width: 1363 });
  await page.goto(controlsDemo);
  await expectViewMode(page, "double");

  const viewModeToggle = await revealReaderControl(page, "Double-page view");
  await viewModeToggle.click();
  await expectViewMode(page, "single");

  const fitToWidth = await revealReaderControl(page, "Fit to width");
  await fitToWidth.click();

  await expectPageLoaded(page.locator(`${currentPageSet} canvas`));
  await expect(page.locator(viewport)).toHaveAttribute(pannable, "true");
  await page.locator(viewport).scrollIntoViewIfNeeded();
};

const getViewportCentre = async (page: Page) => {
  const box = await page.locator(viewport).boundingBox();

  if (box === null) {
    throw new Error("The viewport was not laid out.");
  }

  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

/** Swipes with a finger through the browser, which applies `touch-action`. */
const swipe = async (page: Page, deltaX: number, deltaY: number) => {
  const { x, y } = await getViewportCentre(page);
  const session = await page.context().newCDPSession(page);

  const dispatch = async (
    type: "touchStart" | "touchMove" | "touchEnd",
    touchPoints: { x: number; y: number }[]
  ) => {
    await session.send("Input.dispatchTouchEvent", { touchPoints, type });
  };

  await dispatch("touchStart", [{ x, y }]);

  for (let step = 1; step <= 10; step += 1) {
    // oxlint-disable-next-line no-await-in-loop -- The finger moves one step at a time.
    await dispatch("touchMove", [
      { x: x + (deltaX * step) / 10, y: y + (deltaY * step) / 10 },
    ]);
  }

  await dispatch("touchEnd", []);
  await session.detach();
};

test("drags a page fitted to the width to its top and bottom", async ({
  page,
}) => {
  await openAtFitWidth(page);

  const resting = await getHiddenEdges(page);
  expect(resting.top).toBeGreaterThan(0);

  await dragToLimit(page, 0, 1);
  await expect.poll(() => getHiddenEdges(page)).toMatchObject({ top: 0 });

  await dragToLimit(page, 0, -1);
  await expect.poll(() => getHiddenEdges(page)).toMatchObject({ bottom: 0 });
  await expect(page.locator(pageStatus)).toHaveText(firstPage);
});

test("scrolls a page fitted to the width with the wheel, then the document", async ({
  page,
}) => {
  await openAtFitWidth(page);

  const { x, y } = await getViewportCentre(page);
  const { top } = await getHiddenEdges(page);
  const scrollY = await page.evaluate(() => window.scrollY);

  await page.mouse.move(x, y);
  await page.mouse.wheel(0, 100);
  await expect
    .poll(() => getHiddenEdges(page))
    .toMatchObject({ top: top + 100 });
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);

  await page.mouse.wheel(0, 3000);
  await expect.poll(() => getHiddenEdges(page)).toMatchObject({ bottom: 0 });
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);

  await page.mouse.wheel(0, 100);
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeGreaterThan(scrollY);
});

test("leaves the wheel to the document while the page fits", async ({
  page,
}) => {
  await page.setViewportSize({ height: 600, width: 1363 });
  await page.goto(controlsDemo);
  await expectViewMode(page, "double");
  await expect(page.locator(viewport)).not.toHaveAttribute(pannable);
  await page.locator(viewport).hover();

  const scrollY = await page.evaluate(() => window.scrollY);
  await page.mouse.wheel(0, 100);

  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeGreaterThan(scrollY);
});

test.describe("with touch", () => {
  test.use({ hasTouch: true });

  for (const [direction, deltaX] of [
    ["right to left", 400],
    ["left to right", -400],
  ] as const) {
    test(`pans vertically and turns pages horizontally from ${direction}`, async ({
      page,
    }) => {
      await openAtFitWidth(page);

      if (direction === "left to right") {
        const directionToggle = await revealReaderControl(
          page,
          "Reading direction: Right to left"
        );

        await directionToggle.click();
      }

      const resting = await getHiddenEdges(page);

      await swipe(page, 20, -200);
      await expect
        .poll(() => getHiddenEdges(page).then((edges) => edges.top))
        .toBeGreaterThan(resting.top + 100);
      await expect(page.locator(pageStatus)).toHaveText(firstPage);

      await swipe(page, deltaX, 20);
      await expect(page.locator(pageStatus)).toHaveText(secondPage);
    });
  }

  test("pans a page that a double tap fitted to the width", async ({
    page,
  }) => {
    await openAtFitWidth(page);

    const fitToHeight = await revealReaderControl(page, "Fit to height");
    await fitToHeight.click();
    await expect(page.locator(viewport)).not.toHaveAttribute(pannable);

    const { x, y } = await getViewportCentre(page);
    await page.touchscreen.tap(x, y);
    await page.touchscreen.tap(x, y);
    await expect(page.locator(viewport)).toHaveAttribute(
      "data-page-fit-mode",
      "width"
    );
    await expect(page.locator(viewport)).toHaveAttribute(pannable, "true");

    const resting = await getHiddenEdges(page);
    await swipe(page, 0, 200);
    await expect
      .poll(() => getHiddenEdges(page).then((edges) => edges.top))
      .toBeLessThan(resting.top - 100);
    await expect(page.locator(pageStatus)).toHaveText(firstPage);
  });
});
