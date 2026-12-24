import type { Locator, Page } from "@playwright/test";

import { comparePixels } from "#helpers/pixels";
import { viewport } from "#helpers/selectors";

/**
 * Compares the pages on screen with the readable images they show, and returns
 * the share of the viewport that differs. The images are laid over the pages
 * for a second screenshot, so that both are scaled to the same box by the same
 * browser.
 *
 * @param pages - The pages, each named "Page 1" and so on.
 * @param getReadableSrc - The image a page with that number shows.
 */
export const compareWithReadable = async (
  page: Page,
  pages: Locator,
  getReadableSrc: (pageNumber: string) => string
): Promise<number> => {
  // The controls fade in and out over the pages, and would differ between the
  // two screenshots.
  await page.addStyleTag({
    content:
      ".pcv-toolbar, .pcv-page-navigation { opacity: 0 !important; transition: none !important; }",
  });

  const shown = await page.locator(viewport).screenshot();

  const pageNumbers = await pages.evaluateAll((elements) =>
    elements.map((element) => element.ariaLabel?.replace("Page ", "") ?? "")
  );

  await pages.evaluateAll(async (elements, srcs) => {
    await Promise.all(
      elements.map(async (element, index) => {
        const image = document.createElement("img");
        image.className = "readable-page";
        image.src = srcs[index];
        image.style.cssText =
          "position: absolute; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none;";
        image.style.objectFit = getComputedStyle(element).objectFit;

        // The page around a canvas is not positioned, and the image would
        // cover the whole spread.
        const { parentElement } = element;

        if (
          parentElement !== null &&
          getComputedStyle(parentElement).position === "static"
        ) {
          parentElement.style.position = "relative";
        }

        element.after(image);
        await image.decode();
      })
    );
  }, pageNumbers.map(getReadableSrc));

  const readable = await page.locator(viewport).screenshot();

  await page.evaluate(() => {
    for (const image of document.querySelectorAll(".readable-page")) {
      image.remove();
    }
  });

  return await comparePixels(page, shown, readable);
};
