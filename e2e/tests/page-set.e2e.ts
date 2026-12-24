import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { compareWithReadable } from "#helpers/artwork";
import {
  expectPageCount,
  expectPageLoaded,
  expectViewMode,
  openReader,
  revealReaderControls,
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

const numbered = "numbered";
const comic = "sample-comic";
const comicQuery = `?pages=${comic}`;

const scrambledDemo = "/recipes/scrambled";

const firstNumberedSpread = "Pages 1-2 of 21";
const firstComicSpread = "Pages 1-2 of 6";
const secondComicSpread = "Pages 3-4 of 6";
const lastComicSpread = "Pages 5-6 of 6";

/** A comic page of 1600 by 2000 takes 14 by 17 tiles of 120 pixels. */
const COMIC_TILE_COUNT = 238;

const getSelect = (page: Page) => page.getByLabel("Page set");

const getSavedPosition = (page: Page) =>
  page.getByRole("status", { name: "Saved position" });

const getCurrentCanvases = (page: Page) =>
  page.locator(`${currentPageSet} canvas`);

const expectStatus = async (page: Page, status: string) => {
  await expect(page.locator(pageStatus)).toHaveText(status);
};

/** Expects a page set to be chosen, and the URL to say so. */
const expectSelected = async (page: Page, id: string) => {
  await expect(getSelect(page)).toHaveValue(id);
  await expect
    .poll(() => new URL(page.url()).searchParams.get("pages"))
    .toBe(id === numbered ? null : id);
};

/** Opens a reader on a phone, which has room for one page at a time. */
const openPhoneReader = async (page: Page, path: string) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await page.goto(path);
  await expectViewMode(page, "single");
};

/** Expects every page of the spread on screen to be drawn from its image. */
const expectSpreadLoaded = async (page: Page, count: number) => {
  await expectPageCount(page, count);

  for (let index = 0; index < count; index += 1) {
    // oxlint-disable-next-line no-await-in-loop -- The pages are checked one after the other for a readable failure.
    await expectPageLoaded(getCurrentCanvases(page).nth(index));
  }
};

const artworkPath =
  /^\/(?:basic-pages|plugin-pages|sample-comic|scrambled-pages|srcset-pages)\//u;

/** Records the paths of the artwork the page requests. */
const recordArtwork = (page: Page) => {
  const paths: string[] = [];

  page.on("request", (request) => {
    const { pathname } = new URL(request.url());

    if (artworkPath.test(pathname)) {
      paths.push(pathname);
    }
  });

  return paths;
};

/** Opens a demo through the navigation, the way a visitor gets there. */
const followNavigation = async (page: Page, group: string, label: string) => {
  const navigation = page.getByRole("navigation", { name: "Demo pages" });

  await navigation.getByRole("button", { name: group }).click();
  await navigation.getByRole("link", { exact: true, name: label }).click();
};

/** The link each demo has to the other one. */
const counterpartLink = /^(?:Default stylesheet|Tailwind CSS) demo/u;

/** Expects the canvases to show the drawings of the comic. */
const expectComicDrawn = async (page: Page) => {
  await expectSpreadLoaded(page, 2);
  expect(
    await compareWithReadable(
      page,
      getCurrentCanvases(page),
      (pageNumber) => `/sample-comic/page-${pageNumber}.svg`
    )
  ).toBeLessThan(0.005);
};

/** Expects the tiles of the comic to be back in place. */
const expectComicRestored = async (page: Page) => {
  const pages = page.locator(`${currentPageSet} [role="img"]`);

  await expect(pages).toHaveCount(2);
  await expect(pages.first().locator("> svg")).toHaveCount(COMIC_TILE_COUNT);
  await expect(pages.last().locator("> svg")).toHaveCount(COMIC_TILE_COUNT);
  // The rendition is lettered with the same font as the atlas, which a browser
  // may not have for the drawing. Its label takes a two hundredth of the page.
  expect(
    await compareWithReadable(
      page,
      pages,
      (pageNumber) => `/sample-comic/srcset/page-${pageNumber}-1600w.jpg`
    )
  ).toBeLessThan(0.01);
};

test("carries the comic from one example to the next and across to the counterpart demo", async ({
  page,
}) => {
  const paths = recordArtwork(page);

  await openReader(page, "/");
  await expectSelected(page, numbered);
  await expectStatus(page, firstNumberedSpread);

  await getSelect(page).selectOption(comic);
  await expectSelected(page, comic);
  await expectStatus(page, firstComicSpread);
  await expectComicDrawn(page);

  await followNavigation(page, "Features", "Zoom");
  await expect(page).toHaveURL(/\/features\/zoom\?pages=sample-comic$/u);
  await expectSelected(page, comic);
  await expectComicDrawn(page);

  paths.length = 0;
  await followNavigation(page, "Recipes", "Scrambled");
  await expect(page).toHaveURL(/\/recipes\/scrambled\?pages=sample-comic$/u);
  await expectSelected(page, comic);
  await expect(
    page.locator(`${currentPageSet} [role="img"] > svg`)
  ).toHaveCount(COMIC_TILE_COUNT * 2);
  // The example is about tiles, and is sent no readable page.
  expect(paths).toContain("/sample-comic/scrambled/page-1.jpg");
  expect(
    paths.filter((path) => !path.startsWith("/sample-comic/scrambled/"))
  ).toEqual([]);
  await expectComicRestored(page);

  const { origin } = new URL(page.url());
  await page.getByRole("link", { name: counterpartLink }).click();
  await expect(page).toHaveURL(/\/recipes\/scrambled\?pages=sample-comic$/u);
  await expect.poll(() => new URL(page.url()).origin).not.toBe(origin);
  await expectSelected(page, comic);
  await expectComicRestored(page);
});

test("starts a shorter page set on a page it has, and returns to the longer one", async ({
  page,
}) => {
  await openReader(page, "/");
  await revealReaderControls(page);
  await page.locator(progressSlider).press("End");
  await expectStatus(page, "Page 21 of 21");

  await getSelect(page).selectOption(comic);
  await expectStatus(page, firstComicSpread);
  await expectSpreadLoaded(page, 2);

  await getSelect(page).selectOption(numbered);
  await expectSelected(page, numbered);
  await expectStatus(page, firstNumberedSpread);
  await expectSpreadLoaded(page, 2);
});

test("saves a position for each document and page set", async ({ page }) => {
  await openReader(page, "/recipes/progress");
  await turnThroughScreens(page, ["Pages 3-4 of 21", "Pages 5-6 of 21"]);
  await expect(getSavedPosition(page)).toHaveText("Page 5");

  await getSelect(page).selectOption(comic);
  await expect(getSavedPosition(page)).toHaveText("Not saved yet");
  await expectStatus(page, firstComicSpread);
  await turnToNextScreen(page, secondComicSpread);
  await expect(getSavedPosition(page)).toHaveText("Page 3");

  await getSelect(page).selectOption(numbered);
  await expect(getSavedPosition(page)).toHaveText("Page 5");
  await expectStatus(page, "Pages 5-6 of 21");

  await openReader(page, `/recipes/complete-reader${comicQuery}`);
  await expect(getSavedPosition(page)).toHaveText("Not saved yet");
  await expectStatus(page, firstComicSpread);

  await openReader(page, `/recipes/progress${comicQuery}`);
  await expect(getSavedPosition(page)).toHaveText("Page 3");
  await expectStatus(page, secondComicSpread);
});

test("keeps the choice through a reload and the browser history", async ({
  page,
}) => {
  await openReader(page, "/features/controls");
  await getSelect(page).selectOption(comic);
  await expectStatus(page, firstComicSpread);

  await page.reload();
  await expectSelected(page, comic);
  await expectStatus(page, firstComicSpread);

  await page.goBack();
  await expectSelected(page, numbered);
  await expectStatus(page, firstNumberedSpread);

  await page.goForward();
  await expectSelected(page, comic);
  await expectStatus(page, firstComicSpread);
});

test("changes the page set from the keyboard", async ({ page }) => {
  await openReader(page, "/");
  await getSelect(page).focus();
  await page.keyboard.press("ArrowDown");

  await expectSelected(page, comic);
  await expectStatus(page, firstComicSpread);
  await expect(getSelect(page)).toBeFocused();

  await page.keyboard.press("ArrowUp");
  await expectSelected(page, numbered);
  await expectStatus(page, firstNumberedSpread);
  await expect(getSelect(page)).toBeFocused();
});

test("shows the numbered pages where a link names no page set it knows", async ({
  page,
}) => {
  await openReader(page, "/features/zoom?pages=unknown");
  await expect(getSelect(page)).toHaveValue(numbered);
  await expectStatus(page, firstNumberedSpread);

  await openReader(page, "/features/zoom");
  await expectSelected(page, numbered);
  await expectStatus(page, firstNumberedSpread);

  // A link to the default set stays free of the parameter.
  await followNavigation(page, "Recipes", "Scrambled");
  await expect(page).toHaveURL(/\/recipes\/scrambled$/u);
});

for (const { artwork, path, status } of [
  {
    artwork: /^\/sample-comic\/page-\d\.svg$/u,
    path: "/",
    status: firstComicSpread,
  },
  {
    artwork: /^\/sample-comic\/(?:page-\d|spread)\.svg$/u,
    path: "/features/spread-page",
    status: "Pages 1-2 of 5",
  },
  {
    artwork: /^\/sample-comic\/srcset\/page-\d-800w\.jpg$/u,
    path: "/features/srcset",
    status: firstComicSpread,
  },
  {
    artwork: /^\/sample-comic\/encrypted\/page-\d\.jpg\.enc$/u,
    path: "/plugins/decrypted",
    status: firstComicSpread,
  },
  {
    artwork: /^\/sample-comic\/page-\d\.svg$/u,
    path: "/plugins/watermark",
    status: firstComicSpread,
  },
  {
    artwork: /^\/sample-comic\/page-\d\.svg$/u,
    path: "/recipes/complete-reader",
    status: firstComicSpread,
  },
]) {
  test(`loads the comic on ${path} in the form the example is about, and nothing else`, async ({
    page,
  }) => {
    const paths = recordArtwork(page);

    await openReader(page, `${path}${comicQuery}`);
    await expectStatus(page, status);
    await expectSpreadLoaded(page, 2);

    expect(paths).not.toEqual([]);
    expect(paths.filter((requested) => !artwork.test(requested))).toEqual([]);
  });
}

test("fetches the comic only once it is chosen, and as tiles where tiles are shown", async ({
  page,
}) => {
  const paths = recordArtwork(page);
  const tiles = page.locator(`${currentPageSet} [role="img"] > svg`);

  await openReader(page, scrambledDemo);
  await expect(tiles).toHaveCount(126);
  expect(paths.filter((path) => !path.startsWith("/scrambled-pages/"))).toEqual(
    []
  );

  paths.length = 0;
  await getSelect(page).selectOption(comic);
  await expect(tiles).toHaveCount(COMIC_TILE_COUNT * 2);
  expect(
    paths.filter((path) => !path.startsWith("/sample-comic/scrambled/"))
  ).toEqual([]);
});

test("explains on Text pages that the choice does not apply, and restores it afterwards", async ({
  page,
}) => {
  await openReader(page, `/features/text-pages${comicQuery}`);
  await expect(getSelect(page)).toBeDisabled();
  await expect(getSelect(page)).toHaveValue(comic);
  await expect(getSelect(page)).toHaveAccessibleDescription(/shows no images/u);

  await page.getByRole("link", { name: "Basic" }).click();
  await expect(getSelect(page)).toBeEnabled();
  await expectSelected(page, comic);
  await expectStatus(page, firstComicSpread);
  await expectSpreadLoaded(page, 2);
});

test("lists what to look at in the comic while it is shown", async ({
  page,
}) => {
  const points = page.getByRole("list", { name: "What to look at" });

  await openReader(page, "/");
  await expect(points).toHaveCount(0);

  await getSelect(page).selectOption(comic);
  await expect(points.getByRole("listitem")).toHaveCount(3);
});

test("redirects the page the comic used to have", async ({ page }) => {
  await openReader(page, "/features/sample-comic");
  await expect(page).toHaveURL(/\/\?pages=sample-comic$/u);
  await expectSelected(page, comic);
  await expectStatus(page, firstComicSpread);
});

test("joins the two halves of the drawing at the gutter", async ({ page }) => {
  await openReader(page, `/${comicQuery}`);
  await turnToNextScreen(page, secondComicSpread);
  await expectSpreadLoaded(page, 2);

  const canvases = getCurrentCanvases(page);
  await expect(canvases.first()).toHaveAccessibleName("Page 3");
  await expect(canvases.last()).toHaveAccessibleName("Page 4");

  const leftBox = await canvases.first().boundingBox();
  const rightBox = await canvases.last().boundingBox();

  if (leftBox === null || rightBox === null) {
    throw new Error("The spread was not laid out.");
  }

  expect(leftBox.x + leftBox.width).toBeCloseTo(rightBox.x, 0);
  expect(leftBox.y).toBeCloseTo(rightBox.y, 0);
  expect(leftBox.height).toBeCloseTo(rightBox.height, 0);
});

test("reads the comic from left to right", async ({ page }) => {
  await openReader(page, `/${comicQuery}`);
  await expect(getCurrentCanvases(page).first()).toHaveAccessibleName("Page 1");
  await expect(getCurrentCanvases(page).last()).toHaveAccessibleName("Page 2");

  const first = await getCurrentCanvases(page).first().boundingBox();
  const last = await getCurrentCanvases(page).last().boundingBox();

  if (first === null || last === null) {
    throw new Error("The spread was not laid out.");
  }

  expect(first.x).toBeLessThan(last.x);

  await page.locator(viewport).focus();
  await page.keyboard.press("ArrowRight");
  await expectStatus(page, secondComicSpread);
});

test("keeps the covers of the comic apart and its joined pages together", async ({
  page,
}) => {
  await openReader(page, `/features/spreads${comicQuery}`);
  await expectStatus(page, "Page 1 of 6");
  await turnThroughScreens(page, [
    "Page 2 of 6",
    secondComicSpread,
    lastComicSpread,
  ]);

  await openPhoneReader(page, `/features/spreads${comicQuery}`);
  await turnThroughScreens(page, ["Page 2 of 6", "Page 3 of 6", "Page 4 of 6"]);
});

test("shows the joined pages of the comic as one spread page", async ({
  page,
}) => {
  await openReader(page, `/features/spread-page${comicQuery}`);
  await turnToNextScreen(page, "Page 3 of 5");
  await expectSpreadLoaded(page, 1);
  await expect(
    page.locator(`${currentPageSet} [data-page-layout="spread"]`).first()
  ).toBeVisible();
  await expect(getCurrentCanvases(page)).toHaveAttribute("width", "3200");
  await turnToNextScreen(page, "Pages 4-5 of 5");
});

test("puts the slot pages around the comic", async ({ page }) => {
  await openReader(page, `/features/slots${comicQuery}`);
  await expect(page.locator(`${currentPageSet} ${startSlotPage}`)).toHaveCount(
    2
  );
  await turnThroughScreens(page, [
    firstComicSpread,
    secondComicSpread,
    lastComicSpread,
    "End pages 1-2 of 2",
  ]);
  await expect(page.locator(`${currentPageSet} ${endSlotPage}`)).toHaveCount(2);
});

test("loads the comic in chapters that keep its joined pages together", async ({
  page,
}) => {
  const available = page.getByRole("status", { name: "Pages available" });

  await openReader(page, `/recipes/lazy${comicQuery}`);
  await expect(available).toHaveText("4 of 6");
  await expectSpreadLoaded(page, 2);
  await turnToNextScreen(page, secondComicSpread);
  await expect(available).toHaveText("6 of 6");
  await turnToNextScreen(page, lastComicSpread);
  await expectSpreadLoaded(page, 2);
});

for (const path of ["/", "/features/text-pages", scrambledDemo]) {
  test(`fits the page set on a phone on ${path}`, async ({ page }) => {
    await openPhoneReader(page, `${path}${comicQuery}`);

    const box = await getSelect(page).boundingBox();

    if (box === null) {
      throw new Error("The page set was not laid out.");
    }

    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth
      )
    ).toBe(0);
  });
}
