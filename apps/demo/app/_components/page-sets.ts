import type { ReadingDirection, ViewerPage } from "@publira/comic-viewer";

import {
  encryptedSampleComicPages,
  sampleComicPages,
  spreadPageSampleComicPages,
  srcsetSampleComicPages,
} from "./sample-comic-pages";
import {
  basicSamplePages,
  encryptedSamplePages,
  spreadPageSamplePages,
  srcsetSamplePages,
} from "./sample-pages";
import {
  scrambledSampleComicPages,
  scrambledSamplePages,
} from "./scrambled-pages";
import type { ScrambledPage } from "./scrambled-tiles";

/** The page lists of one set, each prepared for the examples that need it. */
export interface PageLists {
  /** Pages with a cover, or more, on its own before the first spread. */
  cover: readonly ViewerPage[];
  /** The images as AES-GCM encrypted files. */
  encrypted: readonly ViewerPage[];
  /** The whole document, as ordinary images. */
  readable: readonly ViewerPage[];
  /** The images as shuffled tiles. */
  scrambled: readonly ScrambledPage[];
  /** The chapter the pages of the application's own are put around. */
  slots: readonly ViewerPage[];
  /** A document in which one landscape image is a whole spread. */
  spreadPage: readonly ViewerPage[];
  /** The images in several widths. */
  srcset: readonly ViewerPage[];
}

/**
 * Artwork every image example can show. An example reads what it needs from
 * here and never asks which set it was given, so adding an entry to `pageSets`
 * is all another comic takes.
 */
export interface PageSet {
  /** How many pages the lazy example appends at a time. */
  chapterLength: number;
  /**
   * What tells the saved positions of this set from those of the others. It is
   * empty for the default set, whose positions were saved before there were
   * others.
   */
  documentIdSuffix: string;
  /** The value of the `pages` URL parameter. */
  id: string;
  label: string;
  /** What the pages are good for, in a sentence or two. */
  description: string;
  /** What to look at in the artwork, for a set drawn to check a reader by. */
  pointsToCheck: readonly string[];
  pages: PageLists;
  readingDirection: ReadingDirection;
  /** Where the example with a cover starts to pair its pages. */
  spreadStartIndex: number;
}

/** The set shown while the URL names none. */
export const defaultPageSet: PageSet = {
  chapterLength: 7,
  description:
    "The pages here are numbered so that their order is easy to follow.",
  documentIdSuffix: "",
  id: "numbered",
  label: "Numbered pages",
  pages: {
    // The even total leaves the last page unpaired as well as the cover.
    cover: basicSamplePages.slice(0, 8),
    encrypted: encryptedSamplePages,
    readable: basicSamplePages,
    scrambled: scrambledSamplePages,
    // The odd total leaves the last page for the first end page to face.
    slots: basicSamplePages.slice(0, 7),
    spreadPage: spreadPageSamplePages,
    srcset: srcsetSamplePages,
  },
  pointsToCheck: [],
  readingDirection: "rtl",
  spreadStartIndex: 1,
};

export const pageSets: readonly PageSet[] = [
  defaultPageSet,
  {
    // Pages 3 and 4 are one drawing, which a chapter must not break off in.
    chapterLength: 4,
    description:
      "“The Long String” is a short comic to judge lettering, page edges, and the gutter by.",
    documentIdSuffix: ":sample-comic",
    id: "sample-comic",
    label: "The Long String (comic)",
    pages: {
      cover: sampleComicPages,
      encrypted: encryptedSampleComicPages,
      readable: sampleComicPages,
      scrambled: scrambledSampleComicPages,
      slots: sampleComicPages,
      spreadPage: spreadPageSampleComicPages,
      srcset: srcsetSampleComicPages,
    },
    pointsToCheck: [
      "Lettering: the dialogue should stay readable, and page 5 ends in a word set smaller and smaller. The drawings use a font of your device, so the shapes vary a little between devices.",
      "Page edges: the ink border on pages 2 and 5 runs along the very edge of the page, so a clipped edge loses its line. Page 2 also has lettering close to both sides.",
      "Gutter: pages 3 and 4 are one drawing cut in half. The kite string, the horizon, the moon, and the mast of the boat should cross the middle without a gap or a step.",
    ],
    readingDirection: "ltr",
    // Counting from page 2 would tear the drawing on pages 3 and 4 apart.
    spreadStartIndex: 2,
  },
];

/** The URL parameter that names the page set, on every page of both demos. */
const PAGE_SET_PARAMETER = "pages";

/** Reads the set a URL names. A missing or unknown name gives the default. */
export const getPageSet = (searchParams: {
  get: (name: string) => string | null;
}): PageSet => {
  const id = searchParams.get(PAGE_SET_PARAMETER);

  return pageSets.find((pageSet) => pageSet.id === id) ?? defaultPageSet;
};

/**
 * Names a set in a URL, and keeps whatever else the URL holds. The default set
 * is left out, so a link to it stays the plain link it always was.
 *
 * @param href - A path on this site, or an absolute URL.
 */
export const withPageSet = (href: string, pageSet: PageSet): string => {
  // The base only completes a path for the parser, and is taken off again.
  const base = "https://demo.invalid";
  const url = new URL(href, base);

  if (pageSet.id === defaultPageSet.id) {
    url.searchParams.delete(PAGE_SET_PARAMETER);
  } else {
    url.searchParams.set(PAGE_SET_PARAMETER, pageSet.id);
  }

  return url.origin === base
    ? `${url.pathname}${url.search}${url.hash}`
    : url.href;
};
