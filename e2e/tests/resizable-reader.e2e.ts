import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import {
  expectViewMode,
  openReader,
  revealReaderControl,
  turnThroughScreens,
} from "#helpers/reader";
import { currentPageSet, viewport } from "#helpers/selectors";

const availableOption = "Available width";
const settingsDemo = "/recipes/settings";
const resizableDemos = ["/features/spread-page", settingsDemo];

const getWidthOption = (page: Page, name: string) =>
  page
    .getByRole("group", { name: "Reader width" })
    .getByRole("radio", { name });

const getReaderWidth = async (page: Page) => {
  const box = await page.locator(viewport).boundingBox();

  return box?.width ?? 0;
};

/** Expects a reader of about `width`, leaving room for the border of a demo. */
const expectReaderWidth = async (page: Page, width: number) => {
  await expect
    .poll(async () => Math.abs((await getReaderWidth(page)) - width))
    .toBeLessThanOrEqual(2);
};

const expectNoDocumentOverflow = async (page: Page) => {
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
    )
  ).toBeLessThanOrEqual(0);
};

for (const path of resizableDemos) {
  test(`narrows and widens the reader of ${path} by keyboard`, async ({
    page,
  }) => {
    await openReader(page, path);

    const status = page.getByRole("status").filter({ hasText: "Container" });
    const available = getWidthOption(page, availableOption);
    const availableWidth = await getReaderWidth(page);

    await expect(available).toBeChecked();
    await expect(status).toContainText("double-page view");

    await available.focus();
    await page.keyboard.press("ArrowRight");
    await expect(getWidthOption(page, "960 px")).toBeChecked();
    await expectReaderWidth(page, 960);
    await expectViewMode(page, "double");

    await page.keyboard.press("ArrowRight");
    await expectReaderWidth(page, 640);
    await expectViewMode(page, "single");
    await expect(status).toHaveText("Container: 640 px, single-page view", {
      useInnerText: true,
    });

    await page.keyboard.press("ArrowRight");
    await expect(getWidthOption(page, "360 px")).toBeFocused();
    await expectReaderWidth(page, 360);
    await expectNoDocumentOverflow(page);

    // The arrow keys wrap around, back to the first option.
    await page.keyboard.press("ArrowRight");
    await expect(available).toBeChecked();
    await expectReaderWidth(page, availableWidth);
    await expectViewMode(page, "double");
    await expect(status).toContainText("double-page view");
    await expectNoDocumentOverflow(page);
  });

  test(`keeps the reader of ${path} inside a phone screen`, async ({
    page,
  }) => {
    await page.setViewportSize({ height: 800, width: 375 });
    await page.goto(path);
    await expectViewMode(page, "single");

    const availableWidth = await getReaderWidth(page);

    // A width the screen has no room for ends at the width there is.
    await getWidthOption(page, "960 px").check();
    await expectReaderWidth(page, availableWidth);
    await expectNoDocumentOverflow(page);
  });
}

test("keeps the page being read on screen through a change of width", async ({
  page,
}) => {
  await openReader(page, "/features/spread-page");
  await getWidthOption(page, "360 px").check();
  await expectViewMode(page, "single");
  await turnThroughScreens(page, [
    "Page 2 of 8",
    "Page 3 of 8",
    "Page 4 of 8",
    "Page 5 of 8",
  ]);

  // Marks the element, which a reader mounted anew would not carry.
  await page
    .locator(viewport)
    .evaluate((element) => element.classList.add("e2e-mounted"));

  const pageBeingRead = page
    .locator(currentPageSet)
    .getByLabel("Page 5", { exact: true });

  await expect(pageBeingRead).toBeInViewport();

  await getWidthOption(page, availableOption).check();
  await expectViewMode(page, "double");
  await expect(page.locator(".pcv-page-status")).toHaveText("Pages 5-6 of 8");
  await expect(pageBeingRead).toBeInViewport();

  await getWidthOption(page, "640 px").check();
  await expectViewMode(page, "single");
  await expect(pageBeingRead).toBeInViewport();
  await expect(page.locator(viewport)).toContainClass("e2e-mounted");
});

test("keeps a double-page preference through a narrow reader", async ({
  page,
}) => {
  await openReader(page, settingsDemo);

  const doublePage = page
    .getByRole("form", { name: "Reader settings" })
    .getByRole("radio", { name: "Double page" });

  await getWidthOption(page, "360 px").check();
  await expectViewMode(page, "single");
  await expect(doublePage).toBeChecked();
  await expect(
    await revealReaderControl(page, "Double-page view")
  ).toBeDisabled();

  await getWidthOption(page, availableOption).check();
  await expectViewMode(page, "double");
  await expect(doublePage).toBeChecked();
});
