import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import { expectViewMode, revealReaderControls } from "#helpers/reader";
import { getSliderGeometry, getSliderX } from "#helpers/reading-progress";
import { pageStatus, progressSlider, toolbar } from "#helpers/selectors";

const TARGET_SIZE = 44;

const controlsDemo = "/features/controls";
const zoomDemo = "/features/zoom";
const settingsDemo = "/recipes/settings";

const viewportSizes = {
  narrow: { height: 844, width: 390 },
  wide: { height: 900, width: 1280 },
};

/**
 * Expects every control of the toolbar to answer a touch across a target
 * around its centre. A point another control covers fails too, so this also
 * shows that neighbouring targets stay separate.
 */
const expectTouchTargets = async (controls: Locator) => {
  const misses = await controls.evaluateAll(
    (elements, size) =>
      elements.flatMap((element) => {
        const box = element.getBoundingClientRect();
        const reach = size / 2 - 1;
        const centreX = box.x + box.width / 2;
        const centreY = box.y + box.height / 2;

        return [
          [0, 0],
          [-reach, 0],
          [reach, 0],
          [0, -reach],
          [0, reach],
        ].flatMap(([x = 0, y = 0]) =>
          document.elementFromPoint(centreX + x, centreY + y) === element
            ? []
            : `${element.ariaLabel ?? element.textContent} at ${x}, ${y}`
        );
      }),
    TARGET_SIZE
  );

  expect(misses).toStrictEqual([]);
};

/** Turns the reader of the controls demo around to read from left to right. */
const readLeftToRight = async (page: Page) => {
  await page
    .getByRole("button", { name: "Reading direction: Right to left" })
    .click();
  await expect(page.locator(toolbar)).toHaveAttribute("dir", "ltr");
};

for (const [layout, viewportSize] of Object.entries(viewportSizes)) {
  for (const path of [controlsDemo, zoomDemo, settingsDemo]) {
    test(`gives the toolbar of ${path} separate touch targets on a ${layout} layout`, async ({
      page,
    }) => {
      await page.setViewportSize(viewportSize);
      await page.goto(path);
      await expectViewMode(page, layout === "narrow" ? "single" : "double");
      await revealReaderControls(page);
      await page.locator(toolbar).scrollIntoViewIfNeeded();

      await expectTouchTargets(
        page.locator(toolbar).locator("button, input[type=range]")
      );
    });
  }

  for (const direction of ["rtl", "ltr"]) {
    test(`scrubs from beside the track reading ${direction} on a ${layout} layout`, async ({
      page,
    }) => {
      await page.setViewportSize(viewportSize);
      await page.goto(controlsDemo);
      await revealReaderControls(page);

      if (direction === "ltr") {
        await readLeftToRight(page);
      }

      const geometry = await getSliderGeometry(page);
      // Well clear of the track and the thumb, yet inside the target.
      const y = geometry.centreY - 16;

      await page.mouse.move(getSliderX(geometry, 0), y);
      await page.mouse.down();
      await page.mouse.move(getSliderX(geometry, 10), y, { steps: 10 });
      await page.mouse.up();

      // A swipe over the same distance would have turned a single page.
      await expect(page.locator(progressSlider)).toHaveValue("10");
      await expect(page.locator(pageStatus)).toHaveText(
        layout === "narrow" ? "Page 11 of 21" : "Pages 11-12 of 21"
      );
    });
  }
}

test("reaches every control of a narrow toolbar with a visible focus ring", async ({
  page,
}) => {
  await page.setViewportSize(viewportSizes.narrow);
  await page.goto(controlsDemo);
  await revealReaderControls(page);

  const controls = page
    .locator(toolbar)
    .locator("button:enabled, input[type=range]");

  const count = await controls.count();

  expect(count).toBe(5);

  await controls.first().focus();
  // A key press is what makes the browser treat the focus as a visible one.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");

  for (let index = 0; index < count; index += 1) {
    const control = controls.nth(index);

    // oxlint-disable no-await-in-loop -- Each Tab starts from the control the previous one landed on.
    await expect(control).toBeFocused();
    await expect(control).toBeInViewport({ ratio: 1 });

    if ((await control.getAttribute("type")) === "range") {
      // The ring is drawn on the track, whose computed style is out of reach.
      const focused = await control.screenshot();

      await page.keyboard.press("Tab");
      expect(focused.equals(await control.screenshot())).toBe(false);
    } else {
      await expect(control).toHaveCSS("outline-style", "solid");
      await page.keyboard.press("Tab");
    }
    // oxlint-enable no-await-in-loop
  }
});
