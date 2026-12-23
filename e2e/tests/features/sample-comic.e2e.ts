import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import {
  expectPageCount,
  expectPageLoaded,
  expectViewMode,
  openReader,
  revealReaderControl,
  turnToNextScreen,
} from "#helpers/reader";
import { currentPageSet, viewport } from "#helpers/selectors";

const sampleComic = "/features/sample-comic";
const sampleComicImage = /\/sample-comic\/page-\d+\.webp$/u;

/** Records the images of the sample comic the page requests. */
const recordSampleComicRequests = (page: Page) => {
  const urls: string[] = [];

  page.on("request", (request) => {
    if (sampleComicImage.test(request.url())) {
      urls.push(request.url());
    }
  });

  return urls;
};

test("is linked from the first page", async ({ page }) => {
  await page.goto("/");

  const link = page.getByRole("link", { name: "sample comic" });
  await link.click();

  await expect(page).toHaveURL(/\/features\/sample-comic$/u);
});

test("joins the two halves of the drawing at the gutter", async ({ page }) => {
  await openReader(page, sampleComic);
  await turnToNextScreen(page, "Pages 3-4 of 6");

  const pageCanvases = page.locator(`${currentPageSet} canvas`);

  await expectPageCount(page, 2);
  await expect(pageCanvases.first()).toHaveAccessibleName("Page 3");
  await expect(pageCanvases.last()).toHaveAccessibleName("Page 4");
  await expectPageLoaded(pageCanvases.first());
  await expectPageLoaded(pageCanvases.last());

  const leftBox = await pageCanvases.first().boundingBox();
  const rightBox = await pageCanvases.last().boundingBox();

  if (leftBox === null || rightBox === null) {
    throw new Error("The spread was not laid out.");
  }

  expect(leftBox.x + leftBox.width).toBeCloseTo(rightBox.x, 0);
  expect(leftBox.y).toBeCloseTo(rightBox.y, 0);
  expect(leftBox.height).toBeCloseTo(rightBox.height, 0);
});

test("compares view modes, page fits, and zoom on the same page", async ({
  page,
}) => {
  await openReader(page, sampleComic);

  const zoomIn = await revealReaderControl(page, "Zoom in");
  await zoomIn.click();
  await expect(page.getByRole("status", { name: "Zoom scale" })).toHaveText(
    "150%"
  );

  const pageFit = page.getByRole("group", { name: "Page fit" });

  await pageFit.getByRole("button").last().click();
  await expect(page.locator(viewport)).toHaveAttribute(
    "data-page-fit-mode",
    "actual"
  );

  await page.locator(".pcv-view-mode-toggle").click();
  await expectViewMode(page, "single");
  await expectPageCount(page, 1);
});

test("fits a phone without pushing the page sideways", async ({ page }) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await page.goto(sampleComic);
  await expectViewMode(page, "single");
  await revealReaderControl(page, "Zoom in");

  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
    )
  ).toBe(0);
});

test("loads the comic on its own page alone", async ({ page }) => {
  const requests = recordSampleComicRequests(page);

  await openReader(page, "/");
  await expectPageLoaded(page.locator(`${currentPageSet} canvas`).first());
  expect(requests).toEqual([]);

  await openReader(page, sampleComic);
  await expectPageLoaded(page.locator(`${currentPageSet} canvas`).first());
  expect(requests.length).toBeGreaterThan(0);
});
