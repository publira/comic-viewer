import { DemoLink } from "#components/demo-link";
import { PageSetReader } from "#components/page-set-reader";
import { SourceCodePanel } from "#components/source-code-panel";

import { CompleteComicViewer } from "./_components/complete-comic-viewer";
import { UnreliablePageNumber } from "./_components/complete-reader-notes";

import styles from "./page.module.css";

const sourceCode = `import * as ComicViewer from "@publira/comic-viewer";
import { useCallback, useRef, useState, useSyncExternalStore } from "react";

const subscribeToFullscreenChange = (onFullscreenChange) => {
  document.addEventListener("fullscreenchange", onFullscreenChange);

  return () => {
    document.removeEventListener("fullscreenchange", onFullscreenChange);
  };
};

// Whether the API exists never changes, so there is nothing to listen to.
const subscribeToNothing = () => () => undefined;

// Safari on iPhone leaves the property undefined.
const isFullscreenEnabled = () => Boolean(document.fullscreenEnabled);

// Rendering happens on the server, where there is no Fullscreen API to ask.
const getServerFullscreen = () => false;

const useFullscreen = (targetRef) => {
  // Reading the state back from the document, rather than from the return of
  // the request, keeps the control in step however fullscreen was left.
  const isFullscreen = useSyncExternalStore(
    subscribeToFullscreenChange,
    () =>
      targetRef.current !== null &&
      document.fullscreenElement === targetRef.current,
    getServerFullscreen
  );
  const isSupported = useSyncExternalStore(
    subscribeToNothing,
    isFullscreenEnabled,
    getServerFullscreen
  );
  const [refusedAction, setRefusedAction] = useState(null);

  const toggleFullscreen = useCallback(async () => {
    const target = targetRef.current;

    if (target === null) {
      return;
    }

    const wasFullscreen = document.fullscreenElement === target;

    // Taking the message down first lets a second refusal be announced again.
    setRefusedAction(null);

    try {
      await (wasFullscreen
        ? document.exitFullscreen()
        : target.requestFullscreen());
    } catch {
      setRefusedAction(wasFullscreen ? "exit" : "enter");
    }
  }, [targetRef]);

  // A refusal is out of date once the document made the change after all, such
  // as when Escape left fullscreen.
  const failedAction =
    refusedAction === (isFullscreen ? "exit" : "enter") ? refusedAction : null;

  return { failedAction, isFullscreen, isSupported, toggleFullscreen };
};

const getStorageKey = (documentId) =>
  \`comic-viewer:reading-progress:\${documentId}\`;

// The position of every document opened this session, seeded from storage the
// first time a document is asked for and written through to it on every turn.
// The session's own copy is what keeps a reader whose browser refuses storage
// turning pages; only the position outliving the session is lost.
const sessionProgress = new Map();
const progressListeners = new Set();

const subscribeToProgress = (onProgressChange) => {
  progressListeners.add(onProgressChange);

  return () => {
    progressListeners.delete(onProgressChange);
  };
};

const getProgress = (documentId) => {
  const sessionIndex = sessionProgress.get(documentId);

  if (sessionIndex !== undefined) {
    return sessionIndex;
  }

  let storedIndex = null;

  try {
    storedIndex = window.localStorage.getItem(getStorageKey(documentId));
  } catch {
    // A browser set to block site data throws on the very first access.
  }

  // Storage holds whatever an earlier version of an application wrote, so a
  // value that is not a page index is dropped. An empty entry would read as
  // zero, which is a page rather than nothing.
  const index = Number(storedIndex);
  const progress =
    storedIndex !== null &&
    storedIndex.trim() !== "" &&
    Number.isInteger(index) &&
    index >= 0
      ? index
      : null;

  sessionProgress.set(documentId, progress);

  return progress;
};

const setProgress = (documentId, index) => {
  sessionProgress.set(documentId, index);

  try {
    if (index === null) {
      window.localStorage.removeItem(getStorageKey(documentId));
    } else {
      window.localStorage.setItem(getStorageKey(documentId), String(index));
    }
  } catch {
    // The position still stands for as long as this session does.
  }

  for (const listener of progressListeners) {
    listener();
  }
};

// Rendering happens on the server too, where there is no storage to read.
// Its snapshot is a value of its own, so that a position still on its way is
// never taken for a document that has none.
const unrestored = Symbol("unrestored");
const getServerProgress = () => unrestored;

const useReadingProgress = (documentId, pageCount) => {
  const storedIndex = useSyncExternalStore(
    subscribeToProgress,
    useCallback(() => getProgress(documentId), [documentId]),
    getServerProgress
  );

  const saveIndex = useCallback(
    (index) => setProgress(documentId, index),
    [documentId]
  );

  const resetProgress = useCallback(
    () => setProgress(documentId, null),
    [documentId]
  );

  const restoredIndex = typeof storedIndex === "number" ? storedIndex : null;

  return {
    // A document can be shorter than it was when the position was stored, so
    // the index is held inside the document rather than trusted as it comes.
    currentIndex: Math.min(restoredIndex ?? 0, Math.max(0, pageCount - 1)),
    isRestored: storedIndex !== unrestored,
    resetProgress,
    saveIndex,
    storedIndex: restoredIndex,
  };
};

const PageFailure = () => {
  const { error, retry, status } = ComicViewer.usePageLoadState();

  if (status !== "error") {
    return null;
  }

  const handleRetry = (event) => {
    // The button goes away with the failure, so the focus moves to the reader
    // and the arrow keys keep turning pages.
    event.currentTarget.closest(".pcv-viewport").focus({ preventScroll: true });
    retry();
  };

  return (
    <div className="page-failure" role="alert">
      <p>{error.page.title} could not be loaded.</p>
      <button onClick={handleRetry} type="button">
        Retry {error.page.title}
      </button>
    </div>
  );
};

const ZoomControls = () => {
  const { maxZoomScale, minZoomScale, setZoomScale, zoomScale } =
    ComicViewer.useViewerContext();

  return (
    <div>
      <button
        aria-label="Zoom out"
        disabled={zoomScale <= minZoomScale}
        onClick={() => setZoomScale(zoomScale - 0.5)}
        type="button"
      >
        −
      </button>
      <output aria-label="Zoom scale">{Math.round(zoomScale * 100)}%</output>
      <button
        aria-label="Zoom in"
        disabled={zoomScale >= maxZoomScale}
        onClick={() => setZoomScale(zoomScale + 0.5)}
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

export const Reader = ({ documentId, pages }) => {
  const containerRef = useRef(null);
  const { failedAction, isFullscreen, isSupported, toggleFullscreen } =
    useFullscreen(containerRef);
  const { currentIndex, isRestored, resetProgress, saveIndex, storedIndex } =
    useReadingProgress(documentId, pages.length);

  // Held here, the choice survives a change of width such as fullscreen. The
  // viewer still shows single pages where a spread does not fit.
  const [viewMode, setViewMode] = useState("double");

  // Fullscreen takes the container, so the toolbar goes along with it.
  return (
    <>
      <div className="reader" ref={containerRef}>
        {isRestored ? (
          <ComicViewer.Root
            currentIndex={currentIndex}
            onIndexChange={saveIndex}
            onViewModeChange={setViewMode}
            pages={pages}
            viewMode={viewMode}
          >
            <ComicViewer.Viewport>
              {/* The page rail, which a page template alone would replace. */}
              <ComicViewer.ViewportTrack>
                <ComicViewer.ViewportPageSet>
                  <ComicViewer.ViewportPageSlot>
                    {/* The failure covers the page, its containing block. */}
                    <ComicViewer.ViewportPage style={{ position: "relative" }}>
                      <ComicViewer.PageCanvas />
                      <PageFailure />
                    </ComicViewer.ViewportPage>
                  </ComicViewer.ViewportPageSlot>
                </ComicViewer.ViewportPageSet>
              </ComicViewer.ViewportTrack>
            </ComicViewer.Viewport>
            <ComicViewer.Toolbar className="toolbar">
              <ComicViewer.PageProgress>
                <ComicViewer.PageProgressSlider />
                <ComicViewer.PageStatus />
              </ComicViewer.PageProgress>
              <ComicViewer.ViewModeToggle />
              <ComicViewer.ReadingDirectionToggle />
              <ComicViewer.PageFitModeToggle />
              <ZoomControls />
              {isSupported ? (
                <button onClick={toggleFullscreen} type="button">
                  {isFullscreen ? "Exit full screen" : "Enter full screen"}
                </button>
              ) : null}
            </ComicViewer.Toolbar>
            <ComicViewer.PageNavigation />
          </ComicViewer.Root>
        ) : (
          <p>Restoring your place…</p>
        )}
        {failedAction !== null && (
          <p className="fullscreen-failure" role="alert">
            {fullscreenFailureMessages[failedAction]}
          </p>
        )}
      </div>
      <button
        disabled={storedIndex === null}
        onClick={resetProgress}
        type="button"
      >
        Start over
      </button>
    </>
  );
};`;

const CompleteReaderPage = () => (
  <main className={styles.main}>
    <div className={styles.container}>
      <PageSetReader
        documentId="complete-reader-sample"
        list="readable"
        reader={CompleteComicViewer}
      />
      <section className={styles.description}>
        <h2>A complete reader</h2>
        <p>
          This reader carries one session from start to finish. Tap the page to
          show its controls, then turn pages, change the layout, zoom in, and
          fill the screen. The first request for Page <UnreliablePageNumber />{" "}
          is made to fail, so that you can retry it in place. Reload at any
          point, and the reader opens where you left it.
        </p>
        <p>The application owns three pieces of state:</p>
        <ul>
          <li>
            The <strong>reading position</strong>, passed as{" "}
            <code>currentIndex</code> and saved from <code>onIndexChange</code>.
            It is stored under a key of its own, apart from the{" "}
            <DemoLink href="/recipes/progress">Progress</DemoLink> recipe.
          </li>
          <li>
            The <strong>view mode</strong>, passed as <code>viewMode</code>. The
            viewer resets a view mode it holds itself when the reader becomes
            wide or narrow enough to switch layouts, which entering fullscreen
            can cause. This one keeps the choice, and lasts until the page is
            reloaded.
          </li>
          <li>
            The <strong>fullscreen state</strong>, read back from the document
            because the reader can also leave with <kbd>Esc</kbd>. The button is
            left out where the browser does not support fullscreen, and
            everything else works the same. A refused change is reported in an
            alert, as in the{" "}
            <DemoLink href="/recipes/fullscreen">Fullscreen</DemoLink> recipe.
          </li>
        </ul>
        <p>
          The viewer owns the rest. It holds the reading direction, the page
          fit, and the zoom scale, which returns to 100% when the page turns. It
          also tracks which images failed, and <code>usePageLoadState</code>{" "}
          gives the page template the error and the <code>retry</code> function.
          To hold the other settings in the application as well, follow the{" "}
          <DemoLink href="/recipes/settings">Settings</DemoLink> recipe.
        </p>
      </section>
      <SourceCodePanel code={sourceCode} />
    </div>
  </main>
);

export default CompleteReaderPage;
