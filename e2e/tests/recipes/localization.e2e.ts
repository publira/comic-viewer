import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import {
  expectViewMode,
  openReader,
  revealReaderControls,
} from "#helpers/reader";
import { getSliderGeometry, getSliderX } from "#helpers/reading-progress";
import { currentPageSet, pageStatus, progressSlider } from "#helpers/selectors";

const localizationPath = "/recipes/localization";
const firstSpreadStatus = "1〜2 / 21 ページ";

/** Expects the slider to name the pages under its thumb as `text`. */
const expectValueText = async (slider: Locator, text: string) => {
  await expect(slider).toHaveAttribute("aria-valuetext", text);
};

/**
 * Expects the images on screen to be named `names`, and the status and the
 * slider to report those same pages as `text`.
 */
const expectPagesOnScreen = async (
  page: Page,
  names: string[],
  text: string
) => {
  const pageSet = page.locator(currentPageSet);

  await expect(pageSet.locator("canvas")).toHaveCount(names.length);
  await Promise.all(
    names.map((name) =>
      expect(pageSet.getByLabel(name, { exact: true })).toHaveCount(1)
    )
  );
  await expect(page.locator(pageStatus)).toHaveText(text);
  await expectValueText(page.locator(progressSlider), text);
};

test("names the controls and the pages on screen in Japanese", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1280 });
  await page.goto(localizationPath);
  await revealReaderControls(page);

  await expect(page.locator(pageStatus)).toHaveText(firstSpreadStatus);
  await expect(page.getByRole("region", { name: "漫画のページ" })).toHaveClass(
    /pcv-viewport/u
  );

  const slider = page.getByRole("slider", { name: "読書の進み具合" });

  await expectValueText(slider, firstSpreadStatus);

  await page.getByRole("button", { name: "次のページ" }).click();

  await expect(page.locator(pageStatus)).toHaveText("3〜4 / 21 ページ");
  await expectValueText(slider, "3〜4 / 21 ページ");
});

test("announces the spread under the thumb in Japanese during a drag", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1280 });
  await page.goto(localizationPath);
  await revealReaderControls(page);

  const geometry = await getSliderGeometry(page);

  await page.mouse.move(getSliderX(geometry, 0), geometry.centreY);
  await page.mouse.down();
  await page.mouse.move(getSliderX(geometry, 10.5), geometry.centreY, {
    steps: 10,
  });

  await expectValueText(page.locator(progressSlider), "11〜12 / 21 ページ");

  await page.mouse.up();

  await expect(page.locator(pageStatus)).toHaveText("11〜12 / 21 ページ");
});

test("names the page images after the pages the progress reports", async ({
  page,
}) => {
  await openReader(page, localizationPath);
  await revealReaderControls(page);

  await expectPagesOnScreen(page, ["1ページ", "2ページ"], firstSpreadStatus);

  await page.locator(progressSlider).press("End");

  await expectPagesOnScreen(page, ["21ページ"], "21 / 21 ページ");
});

test("names the image of a page shown on its own", async ({ page }) => {
  await page.setViewportSize({ height: 800, width: 390 });
  await page.goto(localizationPath);
  await expectViewMode(page, "single");
  await revealReaderControls(page);

  await expectPagesOnScreen(page, ["1ページ"], "1 / 21 ページ");

  await page.getByRole("button", { name: "次のページ" }).click();

  await expectPagesOnScreen(page, ["2ページ"], "2 / 21 ページ");
});
