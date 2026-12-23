import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { refuseFullscreenRequests } from "#helpers/fullscreen";
import {
  expectPageLoaded,
  expectViewMode,
  openReader,
  revealReaderControl,
  turnThroughScreens,
  turnToNextScreen,
} from "#helpers/reader";
import {
  currentPageSet,
  pageStatus,
  toolbar,
  viewport,
} from "#helpers/selectors";

const completeReaderDemo = "/recipes/complete-reader";
const enterFullscreen = "Enter full screen";
const exitFullscreen = "Exit full screen";

const secondSpread = "Pages 3-4 of 21";
const failingPage = "Page 7 of 21";

const getCanvas = (page: Page, title: string) =>
  page.locator(`${currentPageSet} canvas[aria-label="${title}"]`);

const getSavedPosition = (page: Page) =>
  page.getByRole("status", { name: "Saved position" });

const clickReaderControl = async (page: Page, name: string) => {
  const control = await revealReaderControl(page, name);
  await control.click();
};

/** Expects Page 5 on its own and zoomed, as the session left it. */
const expectZoomedPage = async (page: Page) => {
  await expect(page.locator(pageStatus)).toHaveText("Page 5 of 21");
  await expectViewMode(page, "single");
  await expectPageLoaded(getCanvas(page, "Page 5"));
  await expect(getCanvas(page, "Page 5")).toBeInViewport();
  await expect(page.locator('output[aria-label="Zoom scale"]')).toHaveText(
    "150%"
  );
};

/** Retries Page 7 once it has failed, and expects its image in place. */
const recoverPage = async (page: Page, status: string) => {
  const failure = page.locator(currentPageSet).getByRole("alert");
  await expect(failure).toContainText("Page 7 could not be loaded.");

  await failure.getByRole("button", { name: "Retry Page 7" }).click();
  await expectPageLoaded(getCanvas(page, "Page 7"));
  await expect(failure).toHaveCount(0);
  await expect(page.locator(viewport)).toBeFocused();
  await expect(page.locator(pageStatus)).toHaveText(status);
};

test("carries one reading session from the first page to a reload", async ({
  page,
}) => {
  // The Progress demo gets a position of its own to keep.
  await openReader(page, "/recipes/progress");
  await turnToNextScreen(page, secondSpread);
  await expect(getSavedPosition(page)).toHaveText("Page 3");

  await openReader(page, completeReaderDemo);
  await expect(getSavedPosition(page)).toHaveText("Not saved yet");
  await turnThroughScreens(page, [secondSpread, "Pages 5-6 of 21"]);

  await clickReaderControl(page, "Double-page view");
  await clickReaderControl(page, "Zoom in");
  await expectZoomedPage(page);

  await clickReaderControl(page, enterFullscreen);
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement !== null))
    .toBe(true);
  await expectZoomedPage(page);

  await clickReaderControl(page, exitFullscreen);
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement === null))
    .toBe(true);
  await expectZoomedPage(page);

  await turnThroughScreens(page, ["Page 6 of 21", failingPage]);
  await recoverPage(page, failingPage);

  // Page 9 opens a spread, so the restored position reads the same there.
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator(pageStatus)).toHaveText("Page 8 of 21");
  await turnToNextScreen(page, "Page 9 of 21");
  await expectPageLoaded(getCanvas(page, "Page 9"));
  await expect(getSavedPosition(page)).toHaveText("Page 9");

  await page.reload();
  await expect(page.locator(pageStatus)).toHaveText("Pages 9-10 of 21");
  await expectPageLoaded(getCanvas(page, "Page 9"));
  await expect(getSavedPosition(page)).toHaveText("Page 9");

  await page.goto("/recipes/progress");
  await expect(getSavedPosition(page)).toHaveText("Page 3");
  await expect(page.locator(pageStatus)).toHaveText(secondSpread);
});

test("keeps the chosen view mode through a reader too narrow for a spread", async ({
  page,
}) => {
  await openReader(page, completeReaderDemo);
  await clickReaderControl(page, "Double-page view");
  await expectViewMode(page, "single");

  const doublePageToggle = page.locator(".pcv-view-mode-toggle");

  await page.setViewportSize({ height: 900, width: 600 });
  await expect(doublePageToggle).toBeDisabled();
  await page.setViewportSize({ height: 900, width: 1280 });
  await expect(doublePageToggle).toBeEnabled();
  await expectViewMode(page, "single");
});

test("reads on without fullscreen support", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Document.prototype, "fullscreenEnabled", {
      get: () => false,
    });
  });
  await openReader(page, completeReaderDemo);

  await clickReaderControl(page, "Zoom in");
  await expect(page.locator(toolbar)).not.toContainText(enterFullscreen);
  await turnThroughScreens(page, [
    secondSpread,
    "Pages 5-6 of 21",
    "Pages 7-8 of 21",
  ]);
  await recoverPage(page, "Pages 7-8 of 21");

  await page.getByRole("button", { name: "Start over" }).click();
  await expect(page.locator(pageStatus)).toHaveText("Pages 1-2 of 21");
  await expect(getSavedPosition(page)).toHaveText("Not saved yet");
});

test("fits its controls and a failure on a phone", async ({ page }) => {
  await page.setViewportSize({ height: 844, width: 375 });
  await page.goto(completeReaderDemo);
  await expect(page.locator(pageStatus)).toHaveText("Page 1 of 21");

  const readerBox = await page.locator(viewport).boundingBox();

  for (const name of [
    "Reading direction: Right to left",
    "Page fit: Fit to height",
    "Zoom out",
    "Zoom in",
    enterFullscreen,
  ]) {
    // oxlint-disable-next-line no-await-in-loop -- The controls share one toolbar, which the first one reveals.
    const control = await revealReaderControl(page, name);
    // oxlint-disable-next-line no-await-in-loop -- See above.
    const box = await control.boundingBox();

    if (readerBox === null || box === null) {
      throw new Error("The reader controls were not laid out.");
    }

    expect(box.x).toBeGreaterThanOrEqual(readerBox.x);
    expect(box.x + box.width).toBeLessThanOrEqual(
      readerBox.x + readerBox.width
    );
  }

  await turnThroughScreens(
    page,
    [2, 3, 4, 5, 6, 7].map((pageNumber) => `Page ${pageNumber} of 21`)
  );
  // The controls lie over the page until they hide.
  await page.mouse.move(0, 0);
  await recoverPage(page, failingPage);

  const document = await page.evaluate(() => ({
    clientWidth: window.document.documentElement.clientWidth,
    scrollWidth: window.document.documentElement.scrollWidth,
  }));

  expect(document.scrollWidth).toBe(document.clientWidth);
});

test("explains a refused fullscreen request until a retry succeeds", async ({
  page,
}) => {
  await refuseFullscreenRequests(page, 1);
  await page.setViewportSize({ height: 844, width: 375 });
  await page.goto(completeReaderDemo);
  await turnToNextScreen(page, "Page 2 of 21");

  const failure = page
    .getByRole("alert")
    .filter({ hasText: "Full screen could not be opened." });

  await clickReaderControl(page, enterFullscreen);
  await expect(failure).toBeInViewport({ ratio: 1 });

  await clickReaderControl(page, enterFullscreen);
  await expect(page.locator(toolbar)).toContainText(exitFullscreen);
  await expect(failure).toHaveCount(0);
  await expect(page.locator(pageStatus)).toHaveText("Page 2 of 21");
});
