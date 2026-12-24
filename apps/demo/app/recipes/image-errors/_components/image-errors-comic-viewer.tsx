"use client";

import * as ComicViewer from "@publira/comic-viewer";
import type {
  PageLoadError,
  ReadingDirection,
  ViewerPage,
} from "@publira/comic-viewer";
import { useCallback, useMemo, useState } from "react";
import type { MouseEvent } from "react";

import { getViewerStyle } from "#components/viewer-layout";

import styles from "../page.module.css";

/** The page whose image request the demo can fail. */
const UNREACHABLE_PAGE_TITLE = "Page 2";

/** The page the demo can answer for with data that is not an image. */
const UNDECODABLE_PAGE_TITLE = "Page 3";

/** How long a sample failure takes, so that a retry is seen to start. */
const FAILURE_DELAY_MS = 500;

const wait = (delayMs: number): Promise<void> =>
  // eslint-disable-next-line promise/avoid-new -- A delay is only reachable through the timer callback API.
  new Promise((resolve) => {
    setTimeout(resolve, delayMs);
  });

interface SampleFailures {
  failsRequest: boolean;
  sendsUndecodableData: boolean;
}

/**
 * Stands in for a faulty image server. An application needs none of this: its
 * pages fail on their own, and the page template below recovers them.
 */
const createSampleFailurePlugin = ({
  failsRequest,
  sendsUndecodableData,
}: SampleFailures) =>
  ComicViewer.definePlugin({
    customFetch: async ({ page }, next) => {
      if (failsRequest && page.title === UNREACHABLE_PAGE_TITLE) {
        await wait(FAILURE_DELAY_MS);

        throw new Error("The sample image server is unreachable.");
      }

      if (sendsUndecodableData && page.title === UNDECODABLE_PAGE_TITLE) {
        await wait(FAILURE_DELAY_MS);

        return new TextEncoder().encode("This is not an image.").buffer;
      }

      return next();
    },
    name: "sample-failures",
  });

/** Says what went wrong with a page, from the stage its load failed at. */
const getFailureMessage = ({ page, stage }: PageLoadError): string => {
  switch (stage) {
    case "fetch": {
      return `The image of ${page.title} could not be fetched.`;
    }

    case "decode": {
      return `The image of ${page.title} could not be decoded.`;
    }

    default: {
      return `The image of ${page.title} could not be loaded.`;
    }
  }
};

/**
 * Covers a page whose image failed with the reason and a retry. The page keeps
 * its place in the spread, and its preview stays drawn underneath.
 */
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
      <p>{getFailureMessage(error)}</p>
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

interface ImageErrorsComicViewerProps {
  pages: readonly ViewerPage[];
  readingDirection: ReadingDirection;
}

/** Renders a reader that recovers the pages whose images fail to load. */
export const ImageErrorsComicViewer = ({
  pages,
  readingDirection,
}: ImageErrorsComicViewerProps) => {
  const [failedLoadCount, setFailedLoadCount] = useState(0);
  const [failsRequest, setFailsRequest] = useState(true);
  const [sendsUndecodableData, setSendsUndecodableData] = useState(true);

  const plugins = useMemo(
    () => [createSampleFailurePlugin({ failsRequest, sendsUndecodableData })],
    [failsRequest, sendsUndecodableData]
  );

  // An application would report the failure to its error tracker here.
  const handlePageLoadError = useCallback(() => {
    setFailedLoadCount((count) => count + 1);
  }, []);

  return (
    <>
      <div className={styles.viewer} style={getViewerStyle(pages)}>
        <ComicViewer.Root
          className={styles.viewerContent}
          initialReadingDirection={readingDirection}
          pages={pages}
          plugins={plugins}
        >
          <ComicViewer.Viewport onPageLoadError={handlePageLoadError}>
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
          <ComicViewer.Toolbar />
          <ComicViewer.PageNavigation />
        </ComicViewer.Root>
      </div>
      <div className={styles.stat}>
        <span className={styles.statLabel}>Failed image loads</span>
        <output aria-label="Failed image loads" className={styles.statValue}>
          {failedLoadCount}
        </output>
      </div>
      <label className={styles.failureSwitch}>
        <input
          checked={failsRequest}
          onChange={(event) => {
            setFailsRequest(event.target.checked);
          }}
          type="checkbox"
        />
        Fail the image request of Page 2
      </label>
      <label className={styles.failureSwitch}>
        <input
          checked={sendsUndecodableData}
          onChange={(event) => {
            setSendsUndecodableData(event.target.checked);
          }}
          type="checkbox"
        />
        Send undecodable data for Page 3
      </label>
    </>
  );
};
