"use client";

import * as ComicViewer from "@publira/comic-viewer";
import type { ReadingDirection, ViewerPage } from "@publira/comic-viewer";
import { useRef } from "react";

import { useFullscreen } from "#components/use-fullscreen";
import { getViewerStyle } from "#components/viewer-layout";

import styles from "../page.module.css";

const failureMessages = {
  enter: "Full screen could not be opened. Please try again.",
  exit: "Full screen could not be closed. Try again or press Esc.",
};

const getButtonLabel = (isFullscreen: boolean, isSupported: boolean | null) => {
  if (isSupported === false) {
    return "Full screen unavailable";
  }

  return isFullscreen ? "Exit full screen" : "Enter full screen";
};

interface FullscreenComicViewerProps {
  pages: readonly ViewerPage[];
  readingDirection: ReadingDirection;
}

/** Renders the reader with a control that hands its container to the screen. */
export const FullscreenComicViewer = ({
  pages,
  readingDirection,
}: FullscreenComicViewerProps) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const { failedAction, isFullscreen, isSupported, toggleFullscreen } =
    useFullscreen(containerRef);

  return (
    // The container is the element handed to the screen, so the control stays
    // reachable in fullscreen along with the reader it belongs to.
    <div
      className={styles.viewer}
      ref={containerRef}
      style={getViewerStyle(pages)}
    >
      <ComicViewer.Root
        className={styles.viewerContent}
        initialReadingDirection={readingDirection}
        pages={pages}
      >
        <ComicViewer.Viewport />
        <ComicViewer.Toolbar />
        <ComicViewer.PageNavigation />
      </ComicViewer.Root>
      <button
        aria-pressed={isFullscreen}
        className={styles.fullscreenButton}
        disabled={!isSupported}
        onClick={toggleFullscreen}
        type="button"
      >
        {getButtonLabel(isFullscreen, isSupported)}
      </button>
      {failedAction !== null && (
        <p className={styles.fullscreenFailure} role="alert">
          {failureMessages[failedAction]}
        </p>
      )}
    </div>
  );
};
