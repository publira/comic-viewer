import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { pinchViewport } from "#helpers/gestures";
import { comparePixels } from "#helpers/pixels";
import {
  expectPageOnHalf,
  expectViewMode,
  openReader,
  openShortenedReader,
  turnToNextScreen,
} from "#helpers/reader";
import { currentPageSet, pageStatus, viewport } from "#helpers/selectors";

const scrambledDemo = "/recipes/scrambled";
const firstSpread = ["Page 2", "Page 1"];
const secondSpread = ["Page 4", "Page 3"];
const secondSpreadStatus = "Pages 3-4 of 8";
const currentPages = `${currentPageSet} [role="img"]`;

/** A page of 800 by 1000 takes 7 by 9 tiles of 120 pixels. */
const TILE_COUNT = 63;

/** Expects the pages on screen to have every tile in place. */
const expectTilesDrawn = async (page: Page, titles: string[]) => {
  const pages = page.locator(currentPages);

  await expect(pages).toHaveCount(titles.length);

  for (const [index, title] of titles.entries()) {
    // oxlint-disable-next-line no-await-in-loop -- The pages are checked one after the other for a readable failure.
    await expect(pages.nth(index)).toHaveAccessibleName(title);
    // oxlint-disable-next-line no-await-in-loop -- As above.
    await expect(pages.nth(index).locator("> div")).toHaveCount(TILE_COUNT);
  }
};

/**
 * Expects the pages on screen to look like the readable images their atlases
 * were made from. Those are laid over the tiles for a second screenshot, so
 * that both are scaled to the same box by the same browser.
 */
const expectReadable = async (page: Page) => {
  // The controls fade in and out over the pages, and would differ between the
  // two screenshots.
  await page.addStyleTag({
    content:
      ".pcv-toolbar, .pcv-page-navigation { opacity: 0 !important; transition: none !important; }",
  });

  const tiles = await page.locator(viewport).screenshot();

  await page.locator(currentPages).evaluateAll(async (elements) => {
    await Promise.all(
      elements.map(async (element) => {
        const number = element.ariaLabel?.replace("Page ", "");
        const image = document.createElement("img");
        image.className = "readable-page";
        image.src = `/basic-pages/page-${number}.jpg`;
        image.style.cssText =
          "position: absolute; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; object-fit: fill;";
        element.append(image);
        await image.decode();
      })
    );
  });

  const readable = await page.locator(viewport).screenshot();

  await page.evaluate(() => {
    for (const image of document.querySelectorAll(".readable-page")) {
      image.remove();
    }
  });

  // One gap along the height of a page is nearly a thousandth of the pixels.
  expect(await comparePixels(page, tiles, readable)).toBeLessThan(0.0005);
};

test("puts the tiles of a page back in place at any size", async ({ page }) => {
  await openReader(page, scrambledDemo);
  await expectTilesDrawn(page, firstSpread);
  await expectReadable(page);

  // Neither width divides into whole tiles, and the narrower one leaves the
  // reader room for a single page.
  await page.setViewportSize({ height: 711, width: 1013 });
  await expectTilesDrawn(page, firstSpread);
  await expectReadable(page);

  await page.setViewportSize({ height: 844, width: 390 });
  await expectViewMode(page, "single");
  await expectTilesDrawn(page, ["Page 1"]);
  await expectReadable(page);
});

test("keeps the tiles together through page turns and a zoom", async ({
  page,
}) => {
  await openReader(page, scrambledDemo);
  await expectTilesDrawn(page, firstSpread);

  await turnToNextScreen(page, secondSpreadStatus);
  await expectTilesDrawn(page, secondSpread);
  await expect(page.locator(viewport)).toHaveAttribute(
    "data-transition-state",
    "idle"
  );
  await expectReadable(page);

  await pinchViewport(page, 100, 173);
  await expect(page.locator(viewport)).toHaveAttribute("data-pannable", "true");
  await expectReadable(page);
});

/** Expects a page to keep the shape of its image, and returns its width. */
const expectPageAspectRatio = async (page: Page) => {
  const box = await page.locator(currentPages).first().boundingBox();

  if (box === null) {
    throw new Error("The scrambled page was not laid out.");
  }

  expect(box.width / box.height).toBeCloseTo(0.8, 2);

  return box.width;
};

test.describe("on a touchscreen", () => {
  test.use({ hasTouch: true });

  test("sizes a scrambled page as an image page in each fit mode", async ({
    page,
  }) => {
    await openShortenedReader(page, scrambledDemo);
    await expectTilesDrawn(page, firstSpread);

    const pages = page.locator(currentPages);

    await expectPageOnHalf(page, pages.first(), "left");
    await expectPageOnHalf(page, pages.last(), "right");
    await expectPageAspectRatio(page);

    const viewportBox = await page.locator(viewport).boundingBox();

    if (viewportBox === null) {
      throw new Error("The viewport was not laid out.");
    }

    // A double tap fits the page to the width of its half, where it outgrows
    // the height of the reader.
    const centreX = viewportBox.x + viewportBox.width / 2;
    const centreY = viewportBox.y + viewportBox.height / 2;
    await page.touchscreen.tap(centreX, centreY);
    await page.touchscreen.tap(centreX, centreY);
    await expect(page.locator(viewport)).toHaveAttribute(
      "data-page-fit-mode",
      "width"
    );

    expect(await expectPageAspectRatio(page)).toBeCloseTo(
      viewportBox.width / 2,
      0
    );
    await expectReadable(page);
  });
});

const surfaceError = "A scrambled page reached for a drawing surface.";

/** The objects a page could hold a restored page in. */
const surfaceInterfaces = [
  "CanvasRenderingContext2D",
  "HTMLCanvasElement",
  "ImageBitmap",
  "ImageData",
  "OffscreenCanvas",
  "WebGL2RenderingContext",
  "WebGLRenderingContext",
];

/**
 * Lists the drawing surfaces alive in the page. The browser searches its heap
 * for them, so a canvas that never joins the document is found as well.
 */
const findSurfaces = async (page: Page) => {
  const session = await page.context().newCDPSession(page);
  const found: string[] = [];

  for (const name of surfaceInterfaces) {
    // oxlint-disable-next-line no-await-in-loop -- One search of the heap at a time.
    const prototype = await session.send("Runtime.evaluate", {
      expression: `${name}.prototype`,
    });

    // oxlint-disable-next-line no-await-in-loop -- As above.
    const { objects } = await session.send("Runtime.queryObjects", {
      prototypeObjectId: prototype.result.objectId ?? "",
    });

    // oxlint-disable-next-line no-await-in-loop -- As above.
    const count = await session.send("Runtime.callFunctionOn", {
      functionDeclaration: "function () { return this.length; }",
      objectId: objects.objectId,
      returnByValue: true,
    });

    if (count.result.value !== 0) {
      found.push(name);
    }
  }

  await session.detach();

  return found;
};

test("never holds a restored page in a canvas or an image", async ({
  page,
}) => {
  const imageRequests = new Set<string>();
  page.on("request", (request) => {
    if (request.resourceType() === "image") {
      imageRequests.add(new URL(request.url()).pathname);
    }
  });

  // A surface may be gone again by the time the heap is searched, so the calls
  // that could draw on one or export it are refused and reported as well.
  const surfaceErrors: string[] = [];
  page.on("console", (message) => {
    if (message.text().includes(surfaceError)) {
      surfaceErrors.push(message.text());
    }
  });
  await page.addInitScript((error) => {
    const refuse = () => {
      console.error(error);
      throw new Error(error);
    };

    HTMLCanvasElement.prototype.getContext = refuse;
    OffscreenCanvas.prototype.getContext = refuse;
    window.createImageBitmap = refuse;
    URL.createObjectURL = refuse;
  }, surfaceError);

  await openReader(page, scrambledDemo);
  await expectTilesDrawn(page, firstSpread);
  await turnToNextScreen(page, secondSpreadStatus);
  await expectTilesDrawn(page, secondSpread);
  await expect(page.locator(pageStatus)).toHaveText(secondSpreadStatus);

  await expect(page.locator("canvas")).toHaveCount(0);
  expect(await findSurfaces(page)).toEqual([]);
  expect(surfaceErrors).toEqual([]);

  // The atlases are the only images the browser is ever sent.
  expect(imageRequests).toContain("/scrambled-pages/page-1.jpg");
  expect(
    [...imageRequests].filter((path) => !path.startsWith("/scrambled-pages/"))
  ).toEqual([]);
});

test("offers to load a page again after its atlas failed", async ({ page }) => {
  const atlas = "**/scrambled-pages/page-1.jpg";
  await page.route(atlas, (route) => route.abort());
  await openReader(page, scrambledDemo);

  const alert = page.locator(currentPageSet).getByRole("alert");

  await expect(alert).toContainText("Page 1 could not be loaded.");
  // The facing page is not held up by it.
  await expect(page.locator(currentPages).first().locator("> div")).toHaveCount(
    TILE_COUNT
  );

  await page.unroute(atlas);
  await alert.getByRole("button", { name: "Try again" }).click();

  await expect(alert).toHaveCount(0);
  await expectTilesDrawn(page, firstSpread);
});
