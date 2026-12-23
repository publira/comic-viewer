import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import {
  expectPageLoaded,
  expectSpreadAligned,
  openReader,
  turnThroughScreens,
  turnToNextScreen,
} from "#helpers/reader";
import { currentPageSet, pageStatus, viewport } from "#helpers/selectors";

const imageErrorsDemo = "/recipes/image-errors";

const firstSpreadStatus = "Pages 1-2 of 21";
const secondSpreadStatus = "Pages 3-4 of 21";

/** The two failures the demo starts with, and how each one is cleared. */
const failures = [
  {
    facingPage: "Page 1",
    failedPage: "Page 2",
    message: "The image of Page 2 could not be fetched.",
    status: firstSpreadStatus,
    switchLabel: "Fail the image request of Page 2",
  },
  {
    facingPage: "Page 4",
    failedPage: "Page 3",
    message: "The image of Page 3 could not be decoded.",
    status: secondSpreadStatus,
    switchLabel: "Send undecodable data for Page 3",
  },
] as const;

const getCanvas = (page: Page, title: string) =>
  page.locator(`${currentPageSet} canvas[aria-label="${title}"]`);

const getFailure = (page: Page) =>
  page.locator(currentPageSet).getByRole("alert");

/** Expects as many failed loads as the demo has been told about. */
const expectFailedLoads = async (page: Page, count: number) => {
  await expect(
    page.getByRole("status", { name: "Failed image loads" })
  ).toHaveText(String(count));
};

for (const failure of failures) {
  const { facingPage, failedPage, message, status, switchLabel } = failure;

  test(`restores ${failedPage} in place once its failure is cleared`, async ({
    page,
  }) => {
    await page.clock.install();
    await openReader(page, imageErrorsDemo);

    if (status === secondSpreadStatus) {
      await turnToNextScreen(page, status);
    }

    await expect(getFailure(page)).toContainText(message);
    await expectPageLoaded(getCanvas(page, facingPage));
    // The spread on screen and the one after it hold both failures.
    await expectFailedLoads(page, 2);

    // A document that is reloaded loses the mark.
    await page.evaluate(() => {
      document.documentElement.dataset.kept = "true";
    });

    const retryButton = page.getByRole("button", {
      name: `Retry ${failedPage}`,
    });

    // The failure persists, so one retry adds one failed load and no more.
    await retryButton.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(viewport)).toBeFocused();
    await expectFailedLoads(page, 3);
    await expect(getFailure(page)).toContainText(message);
    // An automatic retry would run during the ten seconds the clock is given.
    await page.clock.runFor(10_000);
    await expectFailedLoads(page, 3);

    // Clearing the failure loads nothing until the reader asks for it.
    await page.getByLabel(switchLabel).uncheck();
    await expect(getFailure(page)).toContainText(message);

    await retryButton.focus();
    await page.keyboard.press("Enter");
    await expectPageLoaded(getCanvas(page, failedPage));
    await expect(getFailure(page)).toHaveCount(0);
    await expectPageLoaded(getCanvas(page, facingPage));

    await expectFailedLoads(page, 3);
    await expect(page.locator(pageStatus)).toHaveText(status);
    await expect(page.locator("html")).toHaveAttribute("data-kept", "true");
  });
}

test("turns pages past a failure, and loads the page again on the way back", async ({
  page,
}) => {
  await openReader(page, imageErrorsDemo);
  await expectFailedLoads(page, 2);

  await turnThroughScreens(page, [
    secondSpreadStatus,
    "Pages 5-6 of 21",
    "Pages 7-8 of 21",
  ]);
  await expectPageLoaded(getCanvas(page, "Page 7"));
  await expectPageLoaded(getCanvas(page, "Page 8"));

  // The failed pages leave the cache once the page turn has settled, so each
  // is attempted once more on the way back.
  await expectSpreadAligned(page);
  await page.locator(viewport).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(pageStatus)).toHaveText("Pages 5-6 of 21");
  await expectSpreadAligned(page);
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(pageStatus)).toHaveText(secondSpreadStatus);
  await expect(getFailure(page)).toContainText("Page 3");
  await expectFailedLoads(page, 4);
});

test("keeps the failure readable on a phone", async ({ page }) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await page.goto(imageErrorsDemo);
  await expect(page.locator(pageStatus)).toHaveText("Page 1 of 21");
  await turnToNextScreen(page, "Page 2 of 21");

  const failure = getFailure(page);
  await expect(failure).toContainText(failures[0].message);

  await page.getByLabel(failures[0].switchLabel).uncheck();
  await failure.getByRole("button", { name: "Retry Page 2" }).click();
  await expectPageLoaded(getCanvas(page, "Page 2"));
  await expect(page.locator(pageStatus)).toHaveText("Page 2 of 21");
});
