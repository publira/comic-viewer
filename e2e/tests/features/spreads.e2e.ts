import { expect, test } from "@playwright/test";

import {
  expectPageCount,
  expectPageOnHalf,
  expectViewMode,
  openShortenedReader,
  turnThroughScreens,
  turnToNextScreen,
} from "#helpers/reader";
import { currentPageSet, viewport } from "#helpers/selectors";

const spreadsDemo = "/features/spreads";

test("places the page before the spread start on the half it faces from", async ({
  page,
}) => {
  await openShortenedReader(page, spreadsDemo);

  const coverCanvas = page.locator(`${currentPageSet} canvas`);

  // Reading right to left, the cover faces the page that follows it from the
  // left half, the one the next spread leaves free.
  await expectPageCount(page, 1);
  await expect(page.locator(currentPageSet)).toHaveAttribute(
    "data-page-side",
    "left"
  );
  await expect(coverCanvas).toHaveAccessibleName("Page 1");
  await expectPageOnHalf(page, coverCanvas, "left");
});

test("opens the first spread after the spread start", async ({ page }) => {
  await openShortenedReader(page, spreadsDemo);
  await turnToNextScreen(page, "Pages 2-3 of 8");

  const pageCanvases = page.locator(`${currentPageSet} canvas`);

  await expectPageCount(page, 2);
  await expect(pageCanvases).toHaveCount(2);
  // The spread starts on the right half, so the earlier page takes it and the
  // page facing it takes the left.
  await expect(pageCanvases.first()).toHaveAccessibleName("Page 3");
  await expect(pageCanvases.last()).toHaveAccessibleName("Page 2");
  await expectPageOnHalf(page, pageCanvases.first(), "left");
  await expectPageOnHalf(page, pageCanvases.last(), "right");
});

test("keeps the unpaired last page on the side a spread starts on", async ({
  page,
}) => {
  await openShortenedReader(page, spreadsDemo);

  await turnThroughScreens(page, [
    "Pages 2-3 of 8",
    "Pages 4-5 of 8",
    "Pages 6-7 of 8",
    "Page 8 of 8",
  ]);

  const lastPageCanvas = page.locator(`${currentPageSet} canvas`);

  await expectPageCount(page, 1);
  await expect(page.locator(currentPageSet)).toHaveAttribute(
    "data-page-side",
    "right"
  );
  await expect(lastPageCanvas).toHaveAccessibleName("Page 8");
  await expectPageOnHalf(page, lastPageCanvas, "right");
});

test("shows the spread of the page being read as the reader widens", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 600 });
  await page.goto("/");
  await expectViewMode(page, "single");
  await turnToNextScreen(page, "Page 2 of 21");
  await expect(page.locator(viewport)).toHaveAttribute(
    "data-transition-state",
    "idle"
  );

  const pageStatus = page.locator(".pcv-page-status");
  const pageCanvases = page.locator(`${currentPageSet} canvas`);

  await page.setViewportSize({ height: 900, width: 1280 });
  await expectViewMode(page, "double");
  await expect(pageStatus).toHaveText("Pages 1-2 of 21");
  await expect(pageCanvases.first()).toHaveAccessibleName("Page 2");
  await expect(pageCanvases.last()).toHaveAccessibleName("Page 1");

  await page.setViewportSize({ height: 900, width: 600 });
  await expectViewMode(page, "single");
  await expect(pageStatus).toHaveText("Page 2 of 21");
  await expect(pageCanvases).toHaveAccessibleName("Page 2");
});
