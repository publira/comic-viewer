import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { dragToLimit, getHiddenEdges } from "#helpers/panning";
import {
  expectPageLoaded,
  expectViewMode,
  revealReaderControl,
} from "#helpers/reader";
import { currentPageSet } from "#helpers/selectors";

const controlsDemo = "/features/controls";

/** Opens the controls demo with its pages at their actual size. */
const openAtActualSize = async (page: Page, viewMode: "single" | "double") => {
  await page.setViewportSize({ height: 936, width: 1363 });
  await page.goto(controlsDemo);
  await expectViewMode(page, "double");

  if (viewMode === "single") {
    const viewModeToggle = await revealReaderControl(page, "Double-page view");
    await viewModeToggle.click();
    await expectViewMode(page, "single");
  }

  const actualSize = await revealReaderControl(page, "Actual size");
  await actualSize.click();

  const canvases = page.locator(`${currentPageSet} canvas`);
  await expect(canvases).toHaveCount(viewMode === "double" ? 2 : 1);
  await expectPageLoaded(canvases.first());
  await expectPageLoaded(canvases.last());
};

for (const viewMode of ["single", "double"] as const) {
  test(`pans an actual-size ${viewMode} view to each edge of its pages`, async ({
    page,
  }) => {
    await openAtActualSize(page, viewMode);

    const resting = await getHiddenEdges(page);

    expect(resting.top).toBeGreaterThan(0);

    await dragToLimit(page, 1, 1);
    await expect
      .poll(() => getHiddenEdges(page))
      .toMatchObject({ left: Math.min(0, resting.left), top: 0 });

    await dragToLimit(page, -1, -1);
    await expect
      .poll(() => getHiddenEdges(page))
      .toMatchObject({ bottom: 0, right: Math.min(0, resting.right) });
  });
}

test("keeps the edges of a panned spread at the viewport after a resize", async ({
  page,
}) => {
  await openAtActualSize(page, "double");
  await dragToLimit(page, 1, 1);
  await expect
    .poll(() => getHiddenEdges(page))
    .toMatchObject({ left: 0, top: 0 });

  // A larger reader hides less of the spread, so the offset has to give way.
  await page.addStyleTag({
    content: `.pcv-root { width: 1300px !important; height: 900px !important; }`,
  });
  await expect
    .poll(() => getHiddenEdges(page))
    .toMatchObject({ left: 0, top: 0 });

  await dragToLimit(page, -1, -1);
  await expect
    .poll(() => getHiddenEdges(page))
    .toMatchObject({ bottom: 0, right: 0 });
});
