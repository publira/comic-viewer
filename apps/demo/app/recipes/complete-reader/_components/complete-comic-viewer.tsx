"use client";

import * as ComicViewer from "@publira/comic-viewer";
import type {
  ReadingDirection,
  ViewerPage,
  ViewMode,
} from "@publira/comic-viewer";
import { useMemo, useRef, useState } from "react";
import type { MouseEvent } from "react";

import { useFullscreen } from "#components/use-fullscreen";
import { useReadingProgress } from "#components/use-reading-progress";
import { getViewerStyle } from "#components/viewer-layout";

import styles from "../page.module.css";

/** The page whose image request fails once, or the last of a shorter document. */
const UNRELIABLE_PAGE_NUMBER = 7;

/**
 * Stands in for an image server with a passing fault: the first request for
 * one page is rejected, and the next one succeeds. An application needs none
 * of this.
 */
const createSampleFailurePlugin = (pages: readonly ViewerPage[]) => {
  const unreliablePage =
    pages[Math.min(UNRELIABLE_PAGE_NUMBER, pages.length) - 1];

  let hasFailed = false;

  return ComicViewer.definePlugin({
    customFetch: ({ page, signal }, next) => {
      if (page.id !== unreliablePage.id || hasFailed || signal.aborted) {
        return next();
      }

      hasFailed = true;

      throw new Error("The sample image server is unreachable.");
    },
    name: "sample-failure",
  });
};

/** Covers a page whose image failed with a message and a retry. */
const PageFailure = () => {
  const { error, retry, status } = ComicViewer.usePageLoadState();

  if (status !== "error" || error === undefined) {
    return null;
  }

  const handleRetry = (event: MouseEvent<HTMLButtonElement>) => {
    // The button goes away with the failure, so the focus moves to the reader
    // and the arrow keys keep turning pages.
    event.currentTarget
      .closest<HTMLElement>(".pcv-viewport")
      ?.focus({ preventScroll: true });
    retry();
  };

  return (
    <div className={styles.pageFailure} role="alert">
      <p>{error.page.title} could not be loaded.</p>
      <button
        className={styles.retryButton}
        onClick={handleRetry}
        type="button"
      >
        Retry {error.page.title}
      </button>
    </div>
  );
};

const ZOOM_STEP = 0.5;

/** Zooms the page on screen through the viewer context, which holds the scale. */
const ZoomControls = () => {
  const { maxZoomScale, minZoomScale, setZoomScale, zoomScale } =
    ComicViewer.useViewerContext();

  return (
    <div className={styles.zoomControls}>
      <button
        aria-label="Zoom out"
        className={styles.toolbarButton}
        disabled={zoomScale <= minZoomScale}
        onClick={() => setZoomScale(zoomScale - ZOOM_STEP)}
        type="button"
      >
        −
      </button>
      <output aria-label="Zoom scale" className={styles.zoomScale}>
        {Math.round(zoomScale * 100)}%
      </output>
      <button
        aria-label="Zoom in"
        className={styles.toolbarButton}
        disabled={zoomScale >= maxZoomScale}
        onClick={() => setZoomScale(zoomScale + ZOOM_STEP)}
        type="button"
      >
        +
      </button>
    </div>
  );
};

const fullscreenFailureMessages = {
  enter: "Full screen could not be opened. Please try again.",
  exit: "Full screen could not be closed. Try again or press Esc.",
};

interface CompleteComicViewerProps {
  /** What the position is stored under, such as a slug or an ID. */
  documentId: string;
  pages: readonly ViewerPage[];
  readingDirection: ReadingDirection;
}

/**
 * Renders a reader for a whole reading session. The application holds the
 * position, the view mode, and the fullscreen state, and the viewer the rest.
 */
export const CompleteComicViewer = ({
  documentId,
  pages,
  readingDirection,
}: CompleteComicViewerProps) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const { failedAction, isFullscreen, isSupported, toggleFullscreen } =
    useFullscreen(containerRef);

  const { currentIndex, isRestored, resetProgress, saveIndex, storedIndex } =
    useReadingProgress(documentId, pages.length);

  // Held here, the choice survives a change of width such as fullscreen. The
  // viewer still shows single pages where a spread does not fit.
  const [viewMode, setViewMode] = useState<ViewMode>("double");
  const plugins = useMemo(() => [createSampleFailurePlugin(pages)], [pages]);

  return (
    <>
      {/* Fullscreen takes the container, so the toolbar goes along with it. */}
      <div
        className={styles.viewer}
        ref={containerRef}
        style={getViewerStyle(pages)}
      >
        {isRestored ? (
          <ComicViewer.Root
            className={styles.viewerContent}
            currentIndex={currentIndex}
            initialReadingDirection={readingDirection}
            onIndexChange={saveIndex}
            onViewModeChange={setViewMode}
            pages={pages}
            plugins={plugins}
            viewMode={viewMode}
          >
            <ComicViewer.Viewport>
              {/* The page rail, which a page template alone would replace. */}
              <ComicViewer.ViewportTrack>
                <ComicViewer.ViewportPageSet>
                  <ComicViewer.ViewportPageSlot>
                    <ComicViewer.ViewportPage className={styles.page}>
                      <ComicViewer.PageCanvas />
                      <PageFailure />
                    </ComicViewer.ViewportPage>
                  </ComicViewer.ViewportPageSlot>
                </ComicViewer.ViewportPageSet>
              </ComicViewer.ViewportTrack>
            </ComicViewer.Viewport>
            <ComicViewer.Toolbar className={styles.toolbar}>
              <ComicViewer.PageProgress className={styles.pageProgress}>
                <ComicViewer.PageProgressSlider />
                <ComicViewer.PageStatus />
              </ComicViewer.PageProgress>
              <ComicViewer.ViewModeToggle />
              <ComicViewer.ReadingDirectionToggle />
              <ComicViewer.PageFitModeToggle />
              <ZoomControls />
              {isSupported ? (
                <button
                  className={styles.toolbarButton}
                  onClick={toggleFullscreen}
                  type="button"
                >
                  {isFullscreen ? "Exit full screen" : "Enter full screen"}
                </button>
              ) : null}
            </ComicViewer.Toolbar>
            <ComicViewer.PageNavigation />
          </ComicViewer.Root>
        ) : (
          <p className={styles.restoring}>Restoring your place…</p>
        )}
        {failedAction !== null && (
          <p className={styles.fullscreenFailure} role="alert">
            {fullscreenFailureMessages[failedAction]}
          </p>
        )}
      </div>
      <div className={styles.progress}>
        <div className={styles.stat}>
          <span className={styles.statLabel}>Saved position</span>
          <output aria-label="Saved position" className={styles.statValue}>
            {storedIndex === null
              ? "Not saved yet"
              : `Page ${currentIndex + 1}`}
          </output>
        </div>
        <button
          className={styles.resetButton}
          disabled={storedIndex === null}
          onClick={resetProgress}
          type="button"
        >
          Start over
        </button>
      </div>
    </>
  );
};
