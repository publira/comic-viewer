import { expect, test } from "@playwright/test";

import {
  expectPageCount,
  expectPageLoaded,
  expectViewMode,
  turnToNextScreen,
} from "#helpers/reader";
import { currentPageSet, pageStatus } from "#helpers/selectors";

const route = "/recipes/fullscreen";
const enterLabel = "Enter full screen";
const exitLabel = "Exit full screen";
const secondSpread = "Pages 3-4 of 21";

test("keeps the reading position across a fullscreen round trip", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1280 });
  await page.goto(route);

  const enterFullscreenButton = page.getByRole("button", {
    name: enterLabel,
  });

  const exitFullscreenButton = page.getByRole("button", {
    name: exitLabel,
  });

  // The control is disabled where the browser refuses fullscreen outright, so
  // this also pins down that the demo reports the API as available.
  await expect(enterFullscreenButton).toBeEnabled();

  await turnToNextScreen(page, secondSpread);

  const boxedReaderBox = await page.locator(".pcv-root").boundingBox();

  if (boxedReaderBox === null) {
    throw new Error("The reader was not laid out.");
  }

  await enterFullscreenButton.click();

  // The label follows the fullscreenchange event rather than the call, so it
  // only flips once the container really is the element filling the screen.
  await expect(exitFullscreenButton).toBeVisible();
  await expect(page.locator(pageStatus)).toHaveText(secondSpread);
  await expectViewMode(page, "double");
  await expectPageCount(page, 2);
  await expectPageLoaded(page.locator(`${currentPageSet} canvas`).first());

  // The screen sizes a fullscreen element, so the reader leaves the box the
  // page keeps it in. Nothing tells the viewer about that: it measures its own
  // container, which is what has to carry the layout across.
  const fullscreenReaderBox = await page.locator(".pcv-root").boundingBox();

  if (fullscreenReaderBox === null) {
    throw new Error("The fullscreen reader was not laid out.");
  }

  expect(fullscreenReaderBox.height).toBeGreaterThan(boxedReaderBox.height);

  await exitFullscreenButton.click();

  await expect(enterFullscreenButton).toBeVisible();
  await expect(page.locator(pageStatus)).toHaveText(secondSpread);
  await expectViewMode(page, "double");
  await expectPageCount(page, 2);
  await expect
    .poll(async () => {
      const restoredReaderBox = await page.locator(".pcv-root").boundingBox();

      return restoredReaderBox?.height;
    })
    .toBeCloseTo(boxedReaderBox.height, 0);
});

for (const viewport of [
  { height: 900, width: 1280 },
  { height: 844, width: 390 },
]) {
  test(`explains a refused fullscreen request at ${viewport.width}px and recovers on a retry`, async ({
    page,
  }) => {
    const pageErrors: Error[] = [];

    page.on("pageerror", (error) => pageErrors.push(error));
    // Only the first two requests are refused, so the third is a real one.
    await page.addInitScript(() => {
      const { requestFullscreen } = Element.prototype;
      let refusals = 2;

      Object.defineProperty(Element.prototype, "requestFullscreen", {
        value(this: Element, options?: FullscreenOptions) {
          if (refusals > 0) {
            refusals -= 1;

            return Promise.reject(new TypeError("Permissions check failed"));
          }

          return requestFullscreen.call(this, options);
        },
      });
    });
    await page.setViewportSize(viewport);
    await page.goto(route);

    const enterFullscreenButton = page.getByRole("button", {
      name: enterLabel,
    });

    const failure = page
      .getByRole("alert")
      .filter({ hasText: "Full screen could not be opened." });

    const position = viewport.width > 768 ? secondSpread : "Page 2 of 21";

    await turnToNextScreen(page, position);

    const expectRefusal = async () => {
      await enterFullscreenButton.click();
      await expect(failure).toBeInViewport({ ratio: 1 });
      await expect(enterFullscreenButton).toBeEnabled();
      await expect(page.locator(pageStatus)).toHaveText(position);
    };

    await expectRefusal();
    await expectRefusal();

    await enterFullscreenButton.click();
    await expect(page.getByRole("button", { name: exitLabel })).toBeVisible();
    await expect(failure).toHaveCount(0);
    await expect(page.locator(pageStatus)).toHaveText(position);
    expect(pageErrors).toEqual([]);
  });
}

test("explains a refused exit until the browser leaves fullscreen", async ({
  page,
}) => {
  const pageErrors: Error[] = [];

  page.on("pageerror", (error) => pageErrors.push(error));
  await page.addInitScript(() => {
    document.exitFullscreen = () =>
      Promise.reject(new TypeError("Not allowed"));
  });
  await page.goto(route);
  await turnToNextScreen(page, secondSpread);
  await page.getByRole("button", { name: enterLabel }).click();

  const exitFullscreenButton = page.getByRole("button", {
    name: exitLabel,
  });

  const failure = page
    .getByRole("alert")
    .filter({ hasText: "Full screen could not be closed." });

  await exitFullscreenButton.click();
  await expect(failure).toBeInViewport({ ratio: 1 });
  await expect(exitFullscreenButton).toBeEnabled();

  // Headless Chromium ignores Escape here, so the untouched native method stands
  // in for a browser that leaves fullscreen without the button.
  await page.evaluate(() => Document.prototype.exitFullscreen.call(document));
  await expect(page.getByRole("button", { name: enterLabel })).toBeEnabled();
  await expect(failure).toHaveCount(0);
  await expect(page.locator(pageStatus)).toHaveText(secondSpread);
  expect(pageErrors).toEqual([]);
});

test("says that fullscreen is unavailable where it is unsupported", async ({
  page,
}) => {
  // Safari on iPhone has no such property.
  await page.addInitScript(() => {
    Object.defineProperty(document, "fullscreenEnabled", {});
  });
  await page.goto(route);
  await expect(
    page.getByRole("button", { name: "Full screen unavailable" })
  ).toBeDisabled();
  await turnToNextScreen(page, secondSpread);
});
