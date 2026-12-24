"use client";

import * as ComicViewer from "@publira/comic-viewer";
import type { ReadingDirection, ViewerPage } from "@publira/comic-viewer";

import { getViewerStyle } from "./viewer-layout";

import styles from "../page.module.css";

interface ImageComicViewerProps {
  initialReadingDirection: ReadingDirection;
  pages: readonly ViewerPage[];
  spreadStartIndex?: number;
}

/** Renders the shared canvas viewer used by the standard image demos. */
const ImageComicViewer = ({
  initialReadingDirection,
  pages,
  spreadStartIndex,
}: ImageComicViewerProps) => (
  <div className={styles.viewer} style={getViewerStyle(pages)}>
    <ComicViewer.Root
      className={styles.viewerContent}
      initialReadingDirection={initialReadingDirection}
      pages={pages}
      spreadStartIndex={spreadStartIndex}
    >
      <ComicViewer.Viewport />
      <ComicViewer.Toolbar />
      <ComicViewer.PageNavigation />
    </ComicViewer.Root>
  </div>
);

interface ComicViewerDemoProps {
  pages: readonly ViewerPage[];
  readingDirection: ReadingDirection;
}

/** Pairs the pages from the first one. */
export const ComicViewerDemo = ({
  pages,
  readingDirection,
}: ComicViewerDemoProps) => (
  <ImageComicViewer initialReadingDirection={readingDirection} pages={pages} />
);

/** Turns from left to right, whichever way the pages were drawn to be read. */
export const LeftToRightComicViewer = ({
  pages,
}: Pick<ComicViewerDemoProps, "pages">) => (
  <ImageComicViewer initialReadingDirection="ltr" pages={pages} />
);

interface CoverComicViewerProps extends ComicViewerDemoProps {
  spreadStartIndex: number;
}

/** Leaves the pages before `spreadStartIndex` on their own. */
export const CoverComicViewer = ({
  pages,
  readingDirection,
  spreadStartIndex,
}: CoverComicViewerProps) => (
  <ImageComicViewer
    initialReadingDirection={readingDirection}
    pages={pages}
    spreadStartIndex={spreadStartIndex}
  />
);
