import type { ViewerPage } from "@publira/comic-viewer";

import {
  sampleComicPlaceholders,
  sampleComicSpreadPlaceholder,
} from "./sample-comic-placeholders.ts";

/** A short comic to judge lettering, page edges, and the gutter by. */
export const sampleComicPages: ViewerPage[] = sampleComicPlaceholders.map(
  (placeholder, index) => ({
    placeholder,
    height: 2000,
    id: `sample-comic-page-${index + 1}`,
    mimeType: "image/svg+xml",
    src: `/sample-comic/page-${index + 1}.svg`,
    title: `Page ${index + 1}`,
    width: 1600,
  })
);

/** The comic as encrypted JPEG files, for the plugin that decrypts them. */
export const encryptedSampleComicPages: ViewerPage[] = sampleComicPages.map(
  (page, index) => ({
    ...page,
    mimeType: "image/jpeg",
    src: `/sample-comic/encrypted/page-${index + 1}.jpg.enc`,
  })
);

/** The widths the comic is served in, each labelled with its own width. */
export const sampleComicWidths = [400, 800, 1600] as const;

export const getSampleComicRendition = (
  pageNumber: number,
  width: number
): string => `/sample-comic/srcset/page-${pageNumber}-${width}w.jpg`;

export const srcsetSampleComicPages: ViewerPage[] = sampleComicPages.map(
  (page, index) => ({
    ...page,
    mimeType: "image/jpeg",
    src: getSampleComicRendition(index + 1, 800),
    srcset: sampleComicWidths
      .map((width) => `${getSampleComicRendition(index + 1, width)} ${width}w`)
      .join(", "),
  })
);

/** Pages 3 and 4 as the one landscape page they are halves of. */
const sampleComicSpread: ViewerPage = {
  height: 2000,
  id: "sample-comic-spread",
  layout: "spread",
  mimeType: "image/svg+xml",
  placeholder: sampleComicSpreadPlaceholder,
  src: "/sample-comic/spread.svg",
  title: "Page 3",
  width: 3200,
};

// The spread is one page of this document, so the pages after it are counted
// from 4 on.
export const spreadPageSampleComicPages: ViewerPage[] = [
  ...sampleComicPages.slice(0, 2),
  sampleComicSpread,
  ...sampleComicPages
    .slice(4)
    .map((page, index) => ({ ...page, title: `Page ${index + 4}` })),
];
