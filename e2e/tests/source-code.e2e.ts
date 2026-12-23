import { readFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

/** The panel every demo page prints its sample code in. */
const panel = "section[aria-labelledby='source-code-heading']";

/** The block Sugar High highlights the sample into, and the parts of it. */
const codeBlock = `${panel} [data-sh-code]`;
const keywords = `${codeBlock} [data-sh-token-type="keyword"]`;
const lineNumbers = `${codeBlock} [data-sh-code-line-number]`;

test("highlights the sample code the demo is made of", async ({ page }) => {
  await page.setViewportSize({ height: 900, width: 1280 });
  await page.goto("/features/zoom");

  await expect(
    page.getByRole("heading", { name: "Source code" })
  ).toBeVisible();

  // The keywords only carry a token type of their own once the TypeScript
  // language configuration reaches the parser.
  await expect(page.locator(keywords).first()).toHaveText("import");
  expect(await page.locator(keywords).count()).toBeGreaterThan(1);

  await expect(page.locator(lineNumbers).first()).toHaveText("1");
});

test("scrolls a long sample inside its own box at a phone width", async ({
  page,
}) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await page.goto("/features/zoom");

  const block = page.locator(`${codeBlock} pre`);
  await expect(block).toBeVisible();

  const overflow = await block.evaluate((element) => ({
    clientWidth: element.clientWidth,
    scrollWidth: element.scrollWidth,
  }));

  expect(overflow.scrollWidth).toBeGreaterThan(overflow.clientWidth);

  // The lines run past the right edge of the block, and stop there: the
  // document itself is no wider than the viewport.
  const document = await page.evaluate(() => ({
    clientWidth: window.document.documentElement.clientWidth,
    scrollWidth: window.document.documentElement.scrollWidth,
  }));

  expect(document.scrollWidth).toBe(document.clientWidth);
});

const shortSample = `import * as ComicViewer from "@publira/comic-viewer";

export const Reader = ({ pages }) => (
  <ComicViewer.Root pages={pages} initialReadingDirection="ltr">
    <ComicViewer.Viewport />
    <ComicViewer.Toolbar />
    <ComicViewer.PageNavigation />
  </ComicViewer.Root>
);`;

/** Reads the file the Tailwind CSS demo prints on `/recipes/complete-reader`. */
const readLongSample = async () => {
  const file = new URL(
    "../../apps/demo-tw/app/recipes/complete-reader/_components/complete-reader.tsx",
    import.meta.url
  );

  const code = await readFile(file, "utf-8");

  return code.trimEnd();
};

const getCopyControls = (page: Page) => ({
  button: page.locator(panel).getByRole("button", { name: "Copy code" }),
  status: page.locator(panel).getByRole("status"),
});

test("copies the sample code exactly, by keyboard and by pointer", async ({
  context,
  page,
}, testInfo) => {
  const isTailwind = testInfo.project.name === "tailwind-css";
  const expected = isTailwind ? await readLongSample() : shortSample;

  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(isTailwind ? "/recipes/complete-reader" : "/features/ltr");

  const { button, status } = getCopyControls(page);

  const readClipboard = () =>
    page.evaluate(() => navigator.clipboard.readText());

  await expect(status).toBeEmpty();
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(status).toHaveText("Copied");
  expect(await readClipboard()).toBe(expected);

  await page.evaluate(() => navigator.clipboard.writeText("replaced"));
  await button.click();
  await expect.poll(readClipboard).toBe(expected);
});

for (const [reason, isAvailable] of [
  ["denied", true],
  ["unavailable", false],
] as const) {
  test(`reports a failed copy when the clipboard is ${reason}`, async ({
    page,
  }) => {
    await page.addInitScript((available) => {
      const clipboard = available
        ? {
            writeText: () =>
              Promise.reject(new DOMException("Denied", "NotAllowedError")),
          }
        : undefined;

      Object.defineProperty(navigator, "clipboard", { value: clipboard });
    }, isAvailable);
    await page.setViewportSize({ height: 844, width: 320 });
    await page.goto("/features/ltr");

    const { button, status } = getCopyControls(page);
    await button.click();
    await expect(status).toContainText("Could not copy");
    await expect(button).toBeInViewport({ ratio: 1 });

    // The message takes a row of its own instead of squeezing the heading.
    const buttonBox = await button.boundingBox();
    const statusBox = await status.boundingBox();
    expect(statusBox?.y).toBeGreaterThanOrEqual(
      (buttonBox?.y ?? 0) + (buttonBox?.height ?? 0)
    );

    // The code stays selectable, as the message suggests.
    const selected = await page
      .locator(`${codeBlock} pre`)
      .evaluate((element) => {
        getSelection()?.selectAllChildren(element);

        return getSelection()?.toString();
      });

    expect(selected).toContain("ComicViewer");

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
    );

    expect(overflow).toBe(0);
  });
}
