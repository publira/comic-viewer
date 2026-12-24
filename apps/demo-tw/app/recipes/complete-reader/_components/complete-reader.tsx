"use client";

import * as ComicViewer from "@publira/comic-viewer";
import type {
  ReadingDirection,
  ViewerPage,
  ViewMode,
} from "@publira/comic-viewer";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from "lucide-react";
import {
  useCallback,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { MouseEvent, RefObject } from "react";

/**
 * The document reports every change, including the ones the page did not ask
 * for, such as leaving fullscreen through Escape or the browser's own control.
 */
const subscribeToFullscreenChange = (onFullscreenChange: () => void) => {
  document.addEventListener("fullscreenchange", onFullscreenChange);

  return () => {
    document.removeEventListener("fullscreenchange", onFullscreenChange);
  };
};

/** Whether the API exists never changes, so there is nothing to listen to. */
const subscribeToNothing = () => () => {
  // The value is fixed for the lifetime of the document.
};

// Safari on iPhone leaves the property undefined.
const isFullscreenEnabled = () => Boolean(document.fullscreenEnabled);

/** Rendering happens on the server, where there is no Fullscreen API to ask. */
const getServerFullscreen = () => false;

type FullscreenAction = "enter" | "exit";

interface Fullscreen {
  /** The last change the browser refused, until a retry or a later change. */
  failedAction: FullscreenAction | null;
  /** Whether the element behind the ref is the one currently filling the screen. */
  isFullscreen: boolean;
  /** Whether this document is allowed to enter fullscreen at all. */
  isSupported: boolean;
  /** Enters or leaves fullscreen. A refusal sets `failedAction`, not a rejection. */
  toggleFullscreen: () => Promise<void>;
}

/**
 * Drives the native Fullscreen API for a single element. A browser only grants
 * a request that comes out of a user gesture, so call `toggleFullscreen`
 * straight from an event handler.
 *
 * The state is read back from the document rather than from the return of the
 * request, which keeps a control in step with what is on screen however
 * fullscreen was left.
 *
 * Only the standard names are used. The prefixed WebKit ones would matter for
 * Safari before 16.4, which is older than the CSS these demos are already
 * written in, such as `light-dark()`, so a fallback could never be reached.
 */
const useFullscreen = (
  targetRef: RefObject<HTMLElement | null>
): Fullscreen => {
  const isFullscreen = useSyncExternalStore(
    subscribeToFullscreenChange,
    () =>
      targetRef.current !== null &&
      document.fullscreenElement === targetRef.current,
    getServerFullscreen
  );

  // Until the browser has hydrated the markup there is no API to ask, so a
  // control renders unavailable and turns usable where fullscreen is offered.
  const isSupported = useSyncExternalStore(
    subscribeToNothing,
    isFullscreenEnabled,
    getServerFullscreen
  );

  const [refusedAction, setRefusedAction] = useState<FullscreenAction | null>(
    null
  );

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

/** Namespaced, so one origin can hold the progress of many documents. */
const getStorageKey = (documentId: string) =>
  `comic-viewer:reading-progress:${documentId}`;

/**
 * Reads the position stored for a document, or `null` when there is none.
 *
 * Storage holds whatever an earlier version of an application wrote, so a
 * value that is not a page index is dropped rather than handed to the viewer,
 * and a browser set to block site data throws on the very first access.
 */
const readStoredIndex = (documentId: string): number | null => {
  let storedIndex: string | null;

  try {
    storedIndex = window.localStorage.getItem(getStorageKey(documentId));
  } catch {
    return null;
  }

  // An empty entry would read as zero, which is a page rather than nothing.
  if (storedIndex === null || storedIndex.trim() === "") {
    return null;
  }

  const index = Number(storedIndex);

  return Number.isInteger(index) && index >= 0 ? index : null;
};

/**
 * The position of every document opened this session, and the store the hook
 * subscribes to. It is seeded from `localStorage` the first time a document is
 * asked for, and written through to it on every turn. Holding the session's
 * own copy is what lets a reader whose browser refuses storage — Safari in a
 * private window, or one set to block site data — keep turning pages: only the
 * position outliving the session is lost.
 */
const sessionProgress = new Map<string, number | null>();
const progressListeners = new Set<() => void>();

const subscribeToProgress = (onProgressChange: () => void) => {
  progressListeners.add(onProgressChange);

  return () => {
    progressListeners.delete(onProgressChange);
  };
};

/** Reads through to storage once per document, then answers from the map. */
const getProgress = (documentId: string): number | null => {
  const sessionIndex = sessionProgress.get(documentId);

  if (sessionIndex !== undefined) {
    return sessionIndex;
  }

  const storedIndex = readStoredIndex(documentId);
  sessionProgress.set(documentId, storedIndex);

  return storedIndex;
};

/** Records a position, or forgets it when given `null`. */
const setProgress = (documentId: string, index: number | null) => {
  sessionProgress.set(documentId, index);

  try {
    if (index === null) {
      window.localStorage.removeItem(getStorageKey(documentId));
    } else {
      window.localStorage.setItem(getStorageKey(documentId), String(index));
    }
  } catch {
    // The position still stands for this session; nothing else is recoverable.
  }

  for (const listener of progressListeners) {
    listener();
  }
};

/**
 * Rendering happens on the server too, where there is no storage to read. The
 * snapshot it renders from is its own value rather than `null`, so that a
 * position still on its way is never taken for a document that has none.
 */
const unrestored = Symbol("unrestored");

/** A stored index, `null` where a document has none, or the server's own. */
type ProgressSnapshot = number | null | typeof unrestored;

const getServerProgress = (): ProgressSnapshot => unrestored;

interface ReadingProgress {
  /** The zero-based index to hand the viewer as `currentIndex`. */
  currentIndex: number;
  /**
   * Whether the stored position has been read back yet. It is false on the
   * server and through hydration, where there is no storage to ask.
   */
  isRestored: boolean;
  /** Forgets the stored position and opens the document at its first page. */
  resetProgress: () => void;
  /** Records the page the reader turned to. Passed as `onIndexChange`. */
  saveIndex: (index: number) => void;
  /** The remembered zero-based index, or `null` while none is remembered. */
  storedIndex: number | null;
}

/**
 * Keeps the page a document was left on in `localStorage`, keyed by document.
 *
 * The viewer holds no opinion about persistence, because where a position
 * belongs — this browser, this session, or an account that follows a reader
 * between devices — is a decision only the application can make. Swapping the
 * storage calls in `getProgress` and `setProgress` for requests to a backend
 * is the whole difference between the two.
 */
const useReadingProgress = (
  documentId: string,
  pageCount: number
): ReadingProgress => {
  // Storage is an external store, and reading it while rendering would make
  // the markup React hydrates differ from the markup the server sent. The
  // snapshot the server renders from is what tells a component that the
  // position has not been read back yet.
  const storedIndex = useSyncExternalStore<ProgressSnapshot>(
    subscribeToProgress,
    useCallback(() => getProgress(documentId), [documentId]),
    getServerProgress
  );

  const saveIndex = useCallback(
    (index: number) => {
      setProgress(documentId, index);
    },
    [documentId]
  );

  const resetProgress = useCallback(() => {
    setProgress(documentId, null);
  }, [documentId]);

  const restoredIndex = storedIndex === unrestored ? null : storedIndex;

  return {
    // A document can be shorter than it was when the position was stored, so
    // the index is held inside the document rather than trusted as it comes.
    currentIndex: Math.min(restoredIndex ?? 0, Math.max(0, pageCount - 1)),
    isRestored: storedIndex !== unrestored,
    storedIndex: restoredIndex,
    resetProgress,
    saveIndex,
  };
};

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
    <div
      className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/70 p-4 text-center text-sm text-slate-100"
      role="alert"
    >
      <p>{error.page.title} could not be loaded.</p>
      <button
        className="min-h-11 cursor-pointer rounded-full bg-white/20 px-4 outline-offset-2 outline-slate-100 hover:bg-white/30 focus-visible:outline-2"
        onClick={handleRetry}
        type="button"
      >
        Retry {error.page.title}
      </button>
    </div>
  );
};

/**
 * The pill every toolbar button wears. The `after` box makes a 44px target of
 * it, inside the space the margin reserves.
 */
const toolbarButtonClassName =
  "relative my-2.5 min-w-11 shrink-0 cursor-pointer rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-slate-100 outline-offset-2 outline-slate-100 transition after:absolute after:inset-x-0 after:-inset-y-2.5 hover:bg-black/80 focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-50 aria-pressed:bg-slate-100/25";

const ZOOM_STEP = 0.5;

/** Zooms the page on screen through the viewer context, which holds the scale. */
const ZoomControls = () => {
  const { maxZoomScale, minZoomScale, setZoomScale, zoomScale } =
    ComicViewer.useViewerContext();

  return (
    <div className="flex shrink-0 items-center gap-1">
      <button
        aria-label="Zoom out"
        className={toolbarButtonClassName}
        disabled={zoomScale <= minZoomScale}
        onClick={() => setZoomScale(zoomScale - ZOOM_STEP)}
        type="button"
      >
        <ZoomOut aria-hidden="true" className="mx-auto size-4" />
      </button>
      <output
        aria-label="Zoom scale"
        className="shrink-0 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-slate-100 tabular-nums"
      >
        {Math.round(zoomScale * 100)}%
      </output>
      <button
        aria-label="Zoom in"
        className={toolbarButtonClassName}
        disabled={zoomScale >= maxZoomScale}
        onClick={() => setZoomScale(zoomScale + ZOOM_STEP)}
        type="button"
      >
        <ZoomIn aria-hidden="true" className="mx-auto size-4" />
      </button>
    </div>
  );
};

const navigationButtonClassName =
  "pointer-events-auto absolute top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/60 p-0 text-slate-100 shadow-lg outline-offset-2 outline-slate-100 transition hover:bg-black/80 focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-50";

/**
 * The page-turn buttons over the page. The logical `start-3` and `end-3` place
 * them on the sides the reading direction gives them, and the icons point the
 * way a page turn goes, which the viewer context reports.
 */
const PageNavigation = () => {
  const { readingDirection } = ComicViewer.useViewerContext();
  const PreviousIcon = readingDirection === "rtl" ? ChevronRight : ChevronLeft;
  const NextIcon = readingDirection === "rtl" ? ChevronLeft : ChevronRight;

  return (
    <ComicViewer.PageNavigation className="pointer-events-none absolute inset-0 z-10 transition duration-150 ease-out aria-hidden:translate-y-2 aria-hidden:opacity-0">
      <ComicViewer.PreviousPageButton
        className={`start-3 ${navigationButtonClassName}`}
      >
        <PreviousIcon aria-hidden="true" className="size-6" />
      </ComicViewer.PreviousPageButton>
      <ComicViewer.NextPageButton
        className={`end-3 ${navigationButtonClassName}`}
      >
        <NextIcon aria-hidden="true" className="size-6" />
      </ComicViewer.NextPageButton>
    </ComicViewer.PageNavigation>
  );
};

const fullscreenFailureMessages = {
  enter: "Full screen could not be opened. Please try again.",
  exit: "Full screen could not be closed. Try again or press Esc.",
};

interface CompleteReaderProps {
  /** What the position is stored under, such as a slug or an ID. */
  documentId: string;
  pages: readonly ViewerPage[];
  readingDirection: ReadingDirection;
}

/**
 * Renders a reader for a whole reading session. The application holds the
 * position, the view mode, and the fullscreen state, and the viewer the rest.
 */
export const CompleteReader = ({
  documentId,
  pages,
  readingDirection,
}: CompleteReaderProps) => {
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
      <section
        aria-label="Comic reader"
        className="relative aspect-[4/5] min-h-96 w-full overflow-hidden rounded-xl md:aspect-[8/5] [&:fullscreen]:rounded-none"
        ref={containerRef}
      >
        {isRestored ? (
          <ComicViewer.Root
            className="relative flex h-full min-h-0 w-full min-w-0 overflow-hidden bg-slate-950 text-slate-100"
            currentIndex={currentIndex}
            initialReadingDirection={readingDirection}
            onIndexChange={saveIndex}
            onViewModeChange={setViewMode}
            pages={pages}
            plugins={plugins}
            viewMode={viewMode}
          >
            {/* The track is three viewports wide and turns pages by translating itself.
        The page set, the slot, and the page each align the half of the spread they
        hold through the `data-page-side` attribute the rail reports. */}
            <ComicViewer.Viewport className="group/viewport relative flex min-h-0 min-w-0 flex-1 touch-pan-y overflow-hidden data-[pannable]:cursor-grab data-[pannable]:touch-none data-[panning]:cursor-grabbing">
              <ComicViewer.ViewportTrack className="flex h-full w-[300%] shrink-0 basis-[300%] [transform:translateX(calc(-33.3333%_+_var(--pcv-drag-offset)))] data-[dragging]:transition-none data-[transition-state=active]:transition-transform data-[transition-state=active]:duration-[260ms] data-[transition-state=active]:ease-out data-[transition-state=active]:data-[slide-direction=left]:[transform:translateX(calc(-66.6667%_+_var(--pcv-drag-offset)))] data-[transition-state=active]:data-[slide-direction=right]:[transform:translateX(var(--pcv-drag-offset))]">
                {/* The pan and the zoom of a pinch gesture apply to the spread on screen. */}
                <ComicViewer.ViewportPageSet className="flex h-full min-w-0 shrink-0 basis-1/3 data-[page-side=left]:justify-start data-[page-side=right]:justify-end data-[rail-slot=current]:[transform:translate(var(--pcv-pan-x,0),var(--pcv-pan-y,0))_scale(var(--pcv-zoom-scale,1))]">
                  {/* A page that is a whole spread on its own keeps both halves of the set,
              so the double-page basis it would otherwise take is given back to it. */}
                  <ComicViewer.ViewportPageSlot className="flex min-w-0 flex-1 items-center justify-center data-[page-side=left]:justify-end data-[page-side=right]:justify-start data-[view-mode=double]:max-w-1/2 data-[view-mode=double]:basis-1/2 data-[view-mode=double]:data-[page-layout=spread]:max-w-full data-[view-mode=double]:data-[page-layout=spread]:basis-full">
                    <ComicViewer.ViewportPage className="relative flex h-full w-full min-w-0 items-center justify-center data-[page-side=left]:justify-end data-[page-side=right]:justify-start">
                      {/* The page fit mode the viewport reports is what sizes the image. */}
                      <ComicViewer.PageCanvas className="h-full max-w-full bg-slate-900 object-contain transition-[filter] duration-150 group-data-[page-fit-mode=actual]/viewport:h-auto group-data-[page-fit-mode=actual]/viewport:w-auto group-data-[page-fit-mode=actual]/viewport:max-w-none group-data-[page-fit-mode=width]/viewport:h-auto group-data-[page-fit-mode=width]/viewport:w-full group-data-[page-fit-mode=width]/viewport:max-w-none data-[placeholder]:brightness-75 data-[placeholder]:saturate-75" />
                      <PageFailure />
                    </ComicViewer.ViewportPage>
                  </ComicViewer.ViewportPageSlot>
                </ComicViewer.ViewportPageSet>
              </ComicViewer.ViewportTrack>
            </ComicViewer.Viewport>
            {/* The toolbar slides out of sight with the `aria-hidden` the viewer sets
        on it while the reader controls are at rest. */}
            <ComicViewer.Toolbar className="absolute inset-x-0 bottom-0 z-10 flex flex-wrap items-center justify-center gap-x-2 bg-linear-to-t from-black/80 via-black/55 to-transparent px-3 pt-8 pb-3 transition duration-150 ease-out aria-hidden:translate-y-2 aria-hidden:opacity-0">
              {/* The controls outgrow one row, so the slider takes a row above them.
            It reports the share of the document its thumb rests at as
            `--pcv-page-progress-fill`, which paints the part of the track behind it,
            and the fill runs the way the reader turns pages. */}
              <ComicViewer.PageProgress className="mx-auto min-w-0 basis-full">
                <ComicViewer.PageProgressSlider className="block h-3.5 w-full cursor-pointer appearance-none bg-transparent p-0 outline-offset-4 outline-slate-100 [--pcv-page-progress-fill-direction:to_right] focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-50 rtl:[--pcv-page-progress-fill-direction:to_left] [&::-moz-range-thumb]:size-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-slate-100 [&::-moz-range-track]:h-1 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-black/65 [&::-moz-range-track]:[background-image:linear-gradient(var(--pcv-page-progress-fill-direction),var(--color-slate-100)_var(--pcv-page-progress-fill),transparent_var(--pcv-page-progress-fill))] [&::-webkit-slider-runnable-track]:h-1 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-black/65 [&::-webkit-slider-runnable-track]:[background-image:linear-gradient(var(--pcv-page-progress-fill-direction),var(--color-slate-100)_var(--pcv-page-progress-fill),transparent_var(--pcv-page-progress-fill))] [&::-webkit-slider-thumb]:-mt-[0.3125rem] [&::-webkit-slider-thumb]:size-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-0 [&::-webkit-slider-thumb]:bg-slate-100" />
                <ComicViewer.PageStatus className="mt-1.5 block text-center text-sm text-slate-100" />
              </ComicViewer.PageProgress>
              <ComicViewer.ViewModeToggle className={toolbarButtonClassName} />
              <ComicViewer.ReadingDirectionToggle
                className={toolbarButtonClassName}
              />
              <ComicViewer.PageFitModeToggle
                className={toolbarButtonClassName}
              />
              <ZoomControls />
              {isSupported ? (
                <button
                  className={toolbarButtonClassName}
                  onClick={toggleFullscreen}
                  type="button"
                >
                  {isFullscreen ? "Exit full screen" : "Enter full screen"}
                </button>
              ) : null}
            </ComicViewer.Toolbar>
            <PageNavigation />
          </ComicViewer.Root>
        ) : (
          <p className="grid h-full w-full place-items-center bg-slate-950 text-sm text-slate-300">
            Restoring your place…
          </p>
        )}
        {failedAction !== null && (
          <p
            className="pointer-events-none absolute end-3 top-3 z-20 max-w-[min(20rem,calc(100%-1.5rem))] rounded-lg bg-black/85 px-3.5 py-2 text-sm text-slate-100 shadow-lg"
            role="alert"
          >
            {fullscreenFailureMessages[failedAction]}
          </p>
        )}
      </section>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-1 basis-48 flex-col gap-1 rounded-xl border border-slate-300 bg-white px-4 py-3 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <span className="text-xs text-slate-600 dark:text-slate-400">
            Saved position
          </span>
          <output
            aria-label="Saved position"
            className="text-lg font-semibold tabular-nums"
          >
            {storedIndex === null
              ? "Not saved yet"
              : `Page ${currentIndex + 1}`}
          </output>
        </div>
        {/* A controlled index is what lets this button return the reader to the
            first page as it clears the stored one. */}
        <button
          className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold shadow-sm transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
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
