"use client";

import * as ComicViewer from "@publira/comic-viewer";
import type { ReadingDirection } from "@publira/comic-viewer";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { memo, useCallback, useEffect, useMemo } from "react";
import type { CSSProperties } from "react";

import { getTileGrid, getTilePlacements } from "#components/scrambled-tiles";
import type { ScrambledPage } from "#components/scrambled-tiles";
import { useScrambledImages } from "#components/use-scrambled-images";
import type { ScrambledImageStatus } from "#components/use-scrambled-images";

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

type PageStyle = CSSProperties & Record<`--${string}`, number>;

/**
 * Lays the tiles of a page out where they belong. Each one is a nested `svg`
 * that shows its own part of the shared atlas, so the readable page exists only
 * as the browser composites them. All of them are placed in whole page pixels
 * and scaled together. Elements sized in percentages would be rounded to the
 * device pixels one by one, and the artwork would step where two tiles meet.
 * The memo keeps the tiles out of the renders a swipe, a pan, and a pinch go
 * through on every move.
 */
const PageTiles = memo(({ page }: { page: ScrambledPage }) => {
  const { atlasHeight, atlasWidth } = getTileGrid(page);

  return getTilePlacements(page).map(
    ({ atlasLeft, atlasTop, height, left, top, width }) => (
      <svg
        aria-hidden="true"
        height={height}
        key={`${left}-${top}`}
        viewBox={`${atlasLeft} ${atlasTop} ${width} ${height}`}
        width={width}
        x={left}
        y={top}
      >
        <image height={atlasHeight} href={page.src} width={atlasWidth} />
      </svg>
    )
  );
});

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
    // The frame is the space a page may take, which the page measures itself by:
    // it is the largest box of its shape that fits. Fitted to the width or
    // shown at its actual size, the page may outgrow the frame, and the
    // containment goes, because the viewer reads that overflow to know how far
    // a page can pan.
    <ComicViewer.ViewportPage className="flex h-full w-full min-w-0 items-center justify-center group-data-[page-fit-mode=height]/viewport:[container-type:size] data-[page-side=left]:justify-end data-[page-side=right]:justify-start">
      <div
        className="relative aspect-[var(--page-width)/var(--page-height)] w-[min(100cqw,100cqh*var(--page-width)/var(--page-height))] flex-none overflow-hidden bg-slate-900 group-data-[page-fit-mode=actual]/viewport:w-[calc(var(--page-width)*1px)] group-data-[page-fit-mode=width]/viewport:w-full"
        data-page-status={status}
        style={pageStyle}
      >
        <svg
          aria-busy={status === "loading" || undefined}
          aria-label={page.title}
          // The outermost tiles reach past the drawing for the page to clip, or a
          // line of its background could show along an edge that falls between
          // two pixels.
          className="absolute inset-0 size-full overflow-visible"
          preserveAspectRatio="none"
          role="img"
          viewBox={`0 0 ${page.width} ${page.height}`}
        >
          {status === "loaded" && <PageTiles page={page} />}
        </svg>
        {status === "error" && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-sm text-slate-100"
            role="alert"
          >
            <p>{page.title} could not be loaded.</p>
            <button
              className="cursor-pointer rounded-full bg-white/20 px-3.5 py-1.5 hover:bg-white/30"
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

interface ScrambledReaderProps {
  pages: readonly ScrambledPage[];
  readingDirection: ReadingDirection;
}

/**
 * A reader whose page images only ever reach the browser as shuffled tiles.
 * The layout template styles the rail as it does for image pages, and its page
 * slot holds no page template, since renderPage draws the page inside it.
 */
export const ScrambledReader = ({
  pages,
  readingDirection,
}: ScrambledReaderProps) => {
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
    <ComicViewer.Root
      className="relative flex h-full min-h-0 w-full min-w-0 overflow-hidden rounded-xl bg-slate-950 text-slate-100 shadow-2xl shadow-slate-950/30"
      initialReadingDirection={readingDirection}
      pages={pages}
    >
      <ComicViewer.Viewport
        className="group/viewport relative flex min-h-0 min-w-0 flex-1 touch-pan-y overflow-hidden data-[pannable]:cursor-grab data-[pannable]:touch-none data-[panning]:cursor-grabbing"
        renderPage={renderPage}
      >
        <ComicViewer.ViewportTrack className="flex h-full w-[300%] shrink-0 basis-[300%] [transform:translateX(calc(-33.3333%_+_var(--pcv-drag-offset)))] data-[dragging]:transition-none data-[transition-state=active]:transition-transform data-[transition-state=active]:duration-[260ms] data-[transition-state=active]:ease-out data-[transition-state=active]:data-[slide-direction=left]:[transform:translateX(calc(-66.6667%_+_var(--pcv-drag-offset)))] data-[transition-state=active]:data-[slide-direction=right]:[transform:translateX(var(--pcv-drag-offset))]">
          {/* The pan and the zoom of a pinch gesture apply to the spread on screen. */}
          <ComicViewer.ViewportPageSet className="flex h-full min-w-0 shrink-0 basis-1/3 data-[page-side=left]:justify-start data-[page-side=right]:justify-end data-[rail-slot=current]:[transform:translate(var(--pcv-pan-x,0),var(--pcv-pan-y,0))_scale(var(--pcv-zoom-scale,1))]">
            <ComicViewer.ViewportPageSlot className="flex min-w-0 flex-1 items-center justify-center data-[page-side=left]:justify-end data-[page-side=right]:justify-start data-[view-mode=double]:max-w-1/2 data-[view-mode=double]:basis-1/2" />
          </ComicViewer.ViewportPageSet>
        </ComicViewer.ViewportTrack>
      </ComicViewer.Viewport>
      {/* The toolbar slides out of sight with the `aria-hidden` the viewer sets
        on it while the reader controls are at rest. */}
      <ComicViewer.Toolbar className="absolute inset-x-0 bottom-0 z-10 flex items-center gap-2 bg-linear-to-t from-black/80 via-black/55 to-transparent px-3 pt-8 pb-3 transition duration-150 ease-out aria-hidden:translate-y-2 aria-hidden:opacity-0">
        {/* The slider reports the share of the document its thumb rests at as
            `--pcv-page-progress-fill`, which paints the part of the track behind it,
            and the fill runs the way the reader turns pages. */}
        <ComicViewer.PageProgress className="mx-auto min-w-0 shrink basis-3/5">
          <ComicViewer.PageProgressSlider className="relative -my-3.75 block h-11 w-full cursor-pointer appearance-none bg-transparent p-0 outline-none [--pcv-page-progress-fill-direction:to_right] disabled:cursor-not-allowed disabled:opacity-50 rtl:[--pcv-page-progress-fill-direction:to_left] [&::-moz-range-thumb]:size-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-slate-100 [&::-moz-range-track]:h-1 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-black/65 [&::-moz-range-track]:[background-image:linear-gradient(var(--pcv-page-progress-fill-direction),var(--color-slate-100)_var(--pcv-page-progress-fill),transparent_var(--pcv-page-progress-fill))] [&::-moz-range-track]:outline-offset-5 [&::-moz-range-track]:outline-slate-100 focus-visible:[&::-moz-range-track]:outline-2 [&::-webkit-slider-runnable-track]:h-1 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-black/65 [&::-webkit-slider-runnable-track]:[background-image:linear-gradient(var(--pcv-page-progress-fill-direction),var(--color-slate-100)_var(--pcv-page-progress-fill),transparent_var(--pcv-page-progress-fill))] [&::-webkit-slider-runnable-track]:outline-offset-5 [&::-webkit-slider-runnable-track]:outline-slate-100 focus-visible:[&::-webkit-slider-runnable-track]:outline-2 [&::-webkit-slider-thumb]:-mt-[0.3125rem] [&::-webkit-slider-thumb]:size-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-0 [&::-webkit-slider-thumb]:bg-slate-100" />
          <ComicViewer.PageStatus className="mt-1.5 block text-center text-sm text-slate-100" />
        </ComicViewer.PageProgress>
      </ComicViewer.Toolbar>
      <PageNavigation />
    </ComicViewer.Root>
  );
};
