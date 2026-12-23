import type { ViewerPage } from "@publira/comic-viewer";

/** A short comic to judge lettering, page edges, and the gutter by. */
export const sampleComicPages: ViewerPage[] = Array.from(
  { length: 6 },
  (_, index) => ({
    height: 2000,
    id: `sample-comic-page-${index + 1}`,
    mimeType: "image/svg+xml",
    src: `/sample-comic/page-${index + 1}.svg`,
    title: `Page ${index + 1}`,
    width: 1600,
  })
);
