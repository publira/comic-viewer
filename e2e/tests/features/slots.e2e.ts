import { expect, test } from "@playwright/test";

import {
  expectPageCount,
  expectSpreadAligned,
  expectViewMode,
  turnThroughScreens,
  turnToNextScreen,
} from "#helpers/reader";
import {
  currentPageSet,
  endSlotPage,
  pageStatus,
  progressSlider,
  startSlotPage,
  viewport,
} from "#helpers/selectors";

const slotsDemo = "/features/slots";

const firstPagesStatus = "Pages 1-2 of 7";

test("turns through the start pages without counting them as pages", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1280 });
  await page.goto(slotsDemo);

  await expect(
    page.getByRole("heading", { name: "Pages around the chapter" })
  ).toBeVisible();
  // The demo counts the spreads from the first start page, so the two of them
  // open the reader facing each other.
  await expect(page.locator(`${currentPageSet} ${startSlotPage}`)).toHaveCount(
    2
  );
  await expectPageCount(page, 2);
  await expect(
    page.locator(`${currentPageSet} ${startSlotPage}[data-slot-page="2"]`)
  ).toBeVisible();
  // An extra page is turned to like any other, yet the numbering the reader
  // sees stays the numbering of the document, so the status names the places
  // they take in their slot rather than giving them page numbers.
  await expect(page.locator(pageStatus)).toHaveText("Start pages 1-2 of 2");

  await turnToNextScreen(page, firstPagesStatus);
  await expect(page.locator(`${currentPageSet} ${startSlotPage}`)).toHaveCount(
    0
  );
});

test("pairs the first end page with the last page of an odd chapter", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1280 });
  await page.goto(slotsDemo);

  await turnThroughScreens(page, [
    firstPagesStatus,
    "Pages 3-4 of 7",
    "Pages 5-6 of 7",
    "Page 7 of 7",
  ]);

  // The last page has no facing page of its own, so the first end page takes
  // the half of the spread next to it without being counted in the status.
  await expectPageCount(page, 2);
  await expect(page.locator(`${currentPageSet} ${endSlotPage}`)).toBeVisible();
  await expect(page.locator(`${currentPageSet} canvas`)).toHaveAccessibleName(
    "Page 7"
  );
  // The viewport is a region rather than a button, so the link the end page
  // holds keeps its own role for assistive technology.
  await expect(
    page
      .getByRole("region", { name: "Comic pages" })
      .getByRole("link", { name: "Back to the first chapter" })
  ).toBeVisible();

  // The end page that follows opens a spread of its own, and is the last
  // screen the reader can reach.
  await turnToNextScreen(page, "End page 2 of 2");
  await expectPageCount(page, 1);
  await expect(
    page.locator(`${currentPageSet} ${endSlotPage}`)
  ).toHaveAttribute("data-slot-page", "2");
  await expect(page.getByRole("button", { name: "Next page" })).toBeDisabled();
});

test("leaves a control on a slot page out of the page-turn edge", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 600 });
  await page.goto(slotsDemo);

  await expectViewMode(page, "single");
  await expect(page.locator(pageStatus)).toHaveText("Start page 1 of 2");

  const startPage = page.locator(`${currentPageSet} ${startSlotPage}`);

  // The disclosure starts inside the edge of the viewport that turns the page,
  // so the click reaches it only while a control keeps the gesture to itself.
  await startPage
    .getByText("Why am I seeing this?")
    .click({ position: { x: 4, y: 4 } });

  await expect(startPage.getByText("Early access comes with")).toBeVisible();
  await expect(page.locator(pageStatus)).toHaveText("Start page 1 of 2");
});

test("tabs through the controls of the spread on screen alone", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1280 });
  await page.goto(slotsDemo);

  const reader = page.locator(viewport);
  const disclosure = reader.getByText("Why am I seeing this?");
  // The slider is the first control after the viewport.
  const slider = page.locator(progressSlider);

  // A control on the spread on screen is reached and answers the keyboard.
  await reader.focus();
  await page.keyboard.press("Tab");
  await expect(disclosure).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(reader.getByText("Early access comes with")).toBeVisible();

  // The start pages now sit in the previous spread.
  await turnToNextScreen(page, firstPagesStatus);
  await expectSpreadAligned(page);
  await reader.focus();
  await page.keyboard.press("Tab");
  await expect(reader).not.toBeFocused();
  await expect(reader.locator(":focus")).toHaveCount(0);
  await expectSpreadAligned(page);

  await turnToNextScreen(page, "Pages 3-4 of 7");
  await expectSpreadAligned(page);

  // The end page and its link now sit in the next spread.
  await turnToNextScreen(page, "Pages 5-6 of 7");
  await expectSpreadAligned(page);
  await slider.focus();
  await page.keyboard.press("Shift+Tab");
  await expect(reader).toBeFocused();
  await expectSpreadAligned(page);

  await turnToNextScreen(page, "Page 7 of 7");
  await expectSpreadAligned(page);
  await slider.focus();
  await page.keyboard.press("Shift+Tab");
  await expect(
    reader.getByRole("link", { name: "Back to the first chapter" })
  ).toBeFocused();
  await expectSpreadAligned(page);
});
