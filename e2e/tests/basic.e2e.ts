import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import {
  expectPageCount,
  expectPageLoaded,
  expectViewMode,
} from "#helpers/reader";
import {
  currentPageSet,
  pageStatus,
  toolbar,
  viewport,
  viewportTrack,
} from "#helpers/selectors";

const homePath = "/";
const guideHeading = "How to read this comic";
const firstSpread = "Pages 1-2 of 21";
const secondSpread = "Pages 3-4 of 21";

const expectControlsHidden = async (page: Page, hidden: boolean) => {
  await expect(page.locator(toolbar)).toHaveAttribute(
    "aria-hidden",
    String(hidden)
  );
};

test("renders the basic reader and navigates through a double-page spread", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1280 });
  await page.goto(homePath);

  await expect(
    page.getByRole("heading", { name: "Basic image loading" })
  ).toBeVisible();
  await expectViewMode(page, "double");
  await expect(page.getByRole("region", { name: "Comic pages" })).toHaveClass(
    /pcv-viewport/u
  );
  await expectPageCount(page, 2);
  await expect(page.locator(pageStatus)).toHaveText(firstSpread);

  await page.locator(viewport).click({ position: { x: 640, y: 300 } });
  await page.getByRole("button", { name: "Next page" }).click();

  await expect(page.locator(pageStatus)).toHaveText(secondSpread);
  await expectPageCount(page, 2);
  await expect(page.locator(viewportTrack)).toHaveCSS(
    "transition-duration",
    "0s"
  );
});

test("uses a single page at a narrow viewport", async ({ page }) => {
  await page.setViewportSize({ height: 900, width: 600 });
  await page.goto(homePath);

  await expectViewMode(page, "single");
  await expectPageCount(page, 1);
  await expect(page.locator(pageStatus)).toHaveText("Page 1 of 21");
});

test("keeps the two pages of a spread meeting at the gutter", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1280 });
  await page.goto(homePath);

  // Both demos size the viewer to the aspect ratio of a full spread, so the
  // pages fill it exactly. Shortening the viewer makes it wider than the pages
  // are, which is where the halves of a spread used to drift apart.
  await page.addStyleTag({
    content: ".pcv-root { height: 420px !important; }",
  });

  const pageCanvases = page.locator(`${currentPageSet} canvas`);
  await expect(pageCanvases).toHaveCount(2);
  await expectPageLoaded(pageCanvases.first());
  await expectPageLoaded(pageCanvases.last());

  const pageSetBox = await page.locator(currentPageSet).boundingBox();
  const leftPageBox = await pageCanvases.first().boundingBox();
  const rightPageBox = await pageCanvases.last().boundingBox();

  if (pageSetBox === null || leftPageBox === null || rightPageBox === null) {
    throw new Error("The current spread was not laid out.");
  }

  // The pages are narrower than the halves they occupy, so this only holds
  // once each page is aligned against the centre line.
  expect(leftPageBox.width).toBeLessThan(pageSetBox.width / 2);
  expect(leftPageBox.x + leftPageBox.width).toBeCloseTo(rightPageBox.x, 0);
  expect(rightPageBox.x).toBeCloseTo(pageSetBox.x + pageSetBox.width / 2, 0);
});

test("introduces the reader with a guide that stays out of its way", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1280 });
  await page.goto(homePath);

  const guide = page.getByRole("region", { name: guideHeading });
  await expect(guide).toBeInViewport({ ratio: 1 });
  await expect(page.locator("body")).toBeFocused();
  await expectControlsHidden(page, true);

  const guideBox = await guide.boundingBox();
  const viewportBox = await page.locator(viewport).boundingBox();

  if (guideBox === null || viewportBox === null) {
    throw new Error("The guide and the reader were not laid out.");
  }

  expect(guideBox.y + guideBox.height).toBeLessThanOrEqual(viewportBox.y);

  // The first click on the left edge already turns the page.
  await page.locator(viewport).click({
    position: { x: viewportBox.width * 0.05, y: viewportBox.height / 4 },
  });
  await expect(page.locator(pageStatus)).toHaveText(secondSpread);
});

test("answers the keys the guide names once Tab reaches the reader", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1280 });
  await page.goto(homePath);

  // The guide takes no focus, so Tab goes from it straight to the reader.
  await page.getByRole("heading", { name: guideHeading }).click();
  await page.keyboard.press("Tab");
  await expect(page.locator(viewport)).toBeFocused();

  await page.keyboard.press("ArrowLeft");
  await expect(page.locator(pageStatus)).toHaveText(secondSpread);

  await page.keyboard.press("ArrowRight");
  await expect(page.locator(pageStatus)).toHaveText(firstSpread);

  await page.keyboard.press("Enter");
  await expectControlsHidden(page, false);

  await page.keyboard.press("Space");
  await expectControlsHidden(page, true);
});

test("keeps the whole first page above the guide on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await page.goto(homePath);

  await expect(page.locator(viewport)).toBeInViewport({ ratio: 1 });

  const guide = page.getByRole("region", { name: guideHeading });
  const guideBox = await guide.boundingBox();
  const viewportBox = await page.locator(viewport).boundingBox();

  if (guideBox === null || viewportBox === null) {
    throw new Error("The guide and the reader were not laid out.");
  }

  expect(guideBox.y).toBeGreaterThanOrEqual(viewportBox.y + viewportBox.height);
});
