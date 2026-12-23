"use client";

import * as ComicViewer from "@publira/comic-viewer";
import { memo, useCallback, useEffect, useMemo } from "react";
import type { CSSProperties } from "react";

import { getTileStyles } from "#components/scrambled-tiles";
import type { ScrambledPage } from "#components/scrambled-tiles";
import { useScrambledImages } from "#components/use-scrambled-images";
import type { ScrambledImageStatus } from "#components/use-scrambled-images";
import { getViewerStyle } from "#components/viewer-layout";

import styles from "../page.module.css";

type PageStyle = CSSProperties & Record<`--${string}`, number>;

/**
 * Lays the tiles of a page out where they belong. Each one is an element that
 * shows its own part of the shared atlas, so the readable page exists only as
 * the browser composites them. The memo keeps the tiles out of the renders a
 * swipe, a pan, and a pinch go through on every move.
 */
const PageTiles = memo(({ page }: { page: ScrambledPage }) =>
  getTileStyles(page).map((style, tile) => (
    // oxlint-disable-next-line react/no-array-index-key -- The position of a tile is its identity.
    <div className={styles.tile} key={tile} style={style} />
  ))
);

PageTiles.displayName = "PageTiles";

interface ScrambledPageViewProps {
  onLoad: (src: string) => void;
  page: ScrambledPage;
  status: ScrambledImageStatus;
}

const ScrambledPageView = ({
  onLoad,
  page,
  status,
}: ScrambledPageViewProps) => {
  const pageStyle = useMemo<PageStyle>(
    () => ({ "--page-height": page.height, "--page-width": page.width }),
    [page.height, page.width]
  );

  useEffect(() => {
    onLoad(page.src);
  }, [onLoad, page.src]);

  return (
    <ComicViewer.ViewportPage className={styles.pageFrame}>
      <div className={styles.page} data-page-status={status} style={pageStyle}>
        <div
          aria-busy={status === "loading" || undefined}
          aria-label={page.title}
          className={styles.tiles}
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- An `img` element would need the readable page as its source.
          role="img"
        >
          {status === "loaded" && <PageTiles page={page} />}
        </div>
        {status === "error" && (
          <div className={styles.pageError} role="alert">
            <p>{page.title} could not be loaded.</p>
            <button
              className={styles.retryButton}
              onClick={() => {
                onLoad(page.src);
              }}
              type="button"
            >
              Try again
            </button>
          </div>
        )}
      </div>
    </ComicViewer.ViewportPage>
  );
};

interface ScrambledComicViewerProps {
  pages: readonly ScrambledPage[];
}

/** Renders pages whose images only ever reach the browser as shuffled tiles. */
export const ScrambledComicViewer = ({ pages }: ScrambledComicViewerProps) => {
  const { getStatus, load } = useScrambledImages();

  const renderPage = useCallback(
    (page: ScrambledPage) => (
      <ScrambledPageView
        onLoad={load}
        page={page}
        status={getStatus(page.src)}
      />
    ),
    [getStatus, load]
  );

  return (
    <div className={styles.viewer} style={getViewerStyle(pages)}>
      <ComicViewer.Root className={styles.viewerContent} pages={pages}>
        <ComicViewer.Viewport renderPage={renderPage} />
        <ComicViewer.Toolbar />
        <ComicViewer.PageNavigation />
      </ComicViewer.Root>
    </div>
  );
};
