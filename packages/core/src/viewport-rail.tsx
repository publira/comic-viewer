import { cloneElement, Fragment } from "react";
import type {
  ReactElement,
  ReactNode,
  TransitionEvent as ReactTransitionEvent,
} from "react";

import type { CustomPropertyStyle } from "./custom-property-style";
import { getPageResolveStatus, usePageResolveStore } from "./page-source";
import type { PageResolveStatus } from "./page-source";
import { isSpreadPage } from "./page-spread";
import { getPageImageKey } from "./use-viewport-images";
import type { PageImage, PageLoadEntry } from "./use-viewport-images";
import { getPageSide } from "./use-viewport-layout";
import type { PageSide, PageTurnDirection } from "./use-viewport-layout";
import type { ViewerPage } from "./viewer-context";
import { getSlotPage } from "./viewer-slot-pages";
import { ViewerSlotProvider } from "./viewer-slots";
import type { ViewportLayoutTemplate } from "./viewport-layout-template";
import {
  ViewportPageInstance,
  ViewportPendingPage,
  ViewportPendingPageProvider,
} from "./viewport-page";
import type { ViewportChildren } from "./viewport-page";
import { ViewportPageSet, ViewportTrack } from "./viewport-template";
import type {
  PageTurnTransitionState,
  ViewportTrackProps,
} from "./viewport-template";

const getRailSlotName = (slot: number): "previous" | "current" | "next" => {
  if (slot === 0) {
    return "previous";
  }

  return slot === 1 ? "current" : "next";
};

/**
 * The React key of each page set of the rail, in the order of `pageIndices`.
 *
 * A set is keyed by its place in the rail, except a set holding a slot page,
 * which is keyed by that page. The rail regroups its pages whenever the view
 * mode changes or a page turns, and a page moved into another set is a page
 * React mounts anew: a slot page holds whatever its author put on it, such as
 * a form or an open dialog, so it would lose that state with the move. Keyed
 * by the slot page, the set it is in keeps its fiber wherever in the rail it
 * goes. The set on screen claims its slot page first, because a slot page can
 * be in two sets at once, and the reader only reaches the one on screen.
 */
const getPageSetKeys = (
  pageIndices: readonly (readonly number[])[],
  isSlotPage: (index: number) => boolean
): string[] => {
  const claimed = new Set<number>();
  const keys = pageIndices.map((_, slot) => `rail-${slot}`);

  for (const slot of [1, 0, 2]) {
    const slotPageIndices = (pageIndices[slot] ?? []).filter(
      (index) => isSlotPage(index) && !claimed.has(index)
    );

    if (slotPageIndices.length > 0) {
      // A spread of two slot pages keeps the one earlier in reading order.
      const slotPageIndex = Math.min(...slotPageIndices);
      claimed.add(slotPageIndex);
      keys[slot] = `slot-page-${slotPageIndex}`;
    }
  }

  return keys;
};

/** A page without metadata reads as failed once its resolver rejected. */
const getPendingPageStatus = (status: PageResolveStatus): "pending" | "error" =>
  status === "error" ? "error" : "pending";

interface ViewportRailProps<TPage extends ViewerPage> {
  activePan: { x: number; y: number };
  activeZoom: { scale: number };
  dragOffset: number;
  endPages: readonly ReactNode[];
  getPageIndices: (spreadIndex: number) => number[];
  isDragging: boolean;
  layoutTemplate: ViewportLayoutTemplate<TPage> | undefined;
  onTransitionEnd: (event: ReactTransitionEvent<HTMLDivElement>) => void;
  pageCount: number;
  pageImages: ReadonlyMap<string, PageImage>;
  pageLoadStates: ReadonlyMap<string, PageLoadEntry<TPage>>;
  pageTemplate: ViewportChildren<TPage> | undefined;
  pages: readonly (TPage | undefined)[];
  railSpreadIndices: readonly (number | undefined)[];
  readingDirection: "rtl" | "ltr";
  renderPage: ((page: TPage, index: number) => ReactNode) | undefined;
  renderPendingPage: ((index: number) => ReactNode) | undefined;
  retryPage: (index: number) => void;
  slideDirection: PageTurnDirection | undefined;
  spreadStartIndex: number;
  startPages: readonly ReactNode[];
  transitionState: PageTurnTransitionState;
  viewMode: "single" | "double";
}

/** Renders the previous, current, and next spreads into the page-turn rail. */
export const ViewportRail = <TPage extends ViewerPage>({
  activePan,
  activeZoom,
  dragOffset,
  endPages,
  getPageIndices,
  isDragging,
  layoutTemplate,
  onTransitionEnd,
  pageCount,
  pageImages,
  pageLoadStates,
  pageTemplate,
  pages,
  railSpreadIndices,
  readingDirection,
  renderPage,
  renderPendingPage,
  retryPage,
  slideDirection,
  spreadStartIndex,
  startPages,
  transitionState,
  viewMode,
}: ViewportRailProps<TPage>): ReactElement => {
  const resolveStore = usePageResolveStore("Viewport");
  const trackTemplate = layoutTemplate?.track;
  const pageSetTemplate = layoutTemplate?.pageSet;
  const pageSlotTemplate = layoutTemplate?.pageSlot;

  // Only a spread has two halves, so a page takes a side in double-page mode
  // alone.
  const getSide = (index: number): PageSide | undefined =>
    viewMode === "double"
      ? getPageSide(index, spreadStartIndex, readingDirection, pages)
      : undefined;

  // A spread page reports its layout in both view modes, because it is the
  // width of two pages whether or not the other one is on screen.
  const getLayout = (index: number): "spread" | undefined =>
    isSpreadPage(index, pages) ? "spread" : undefined;

  const pageIndicesBySlot = railSpreadIndices.map((spreadIndex) =>
    spreadIndex === undefined ? [] : getPageIndices(spreadIndex)
  );

  const pageSetKeys = getPageSetKeys(
    pageIndicesBySlot,
    (index) =>
      getSlotPage(index, pageCount, { endPages, startPages }) !== undefined
  );

  const pageSets = railSpreadIndices.map((spreadIndex, slot) => {
    const currentPageSetStyle: CustomPropertyStyle = {
      ...pageSetTemplate?.props.style,
      "--pcv-pan-x": `${activePan.x}px`,
      "--pcv-pan-y": `${activePan.y}px`,
      "--pcv-zoom-scale": activeZoom.scale,
    };

    const pageSetStyle =
      slot === 1 ? currentPageSetStyle : pageSetTemplate?.props.style;

    const pageIndices = pageIndicesBySlot[slot] ?? [];

    const pageSetProps = {
      "aria-hidden": slot !== 1 || undefined,
      "data-page-count": pageIndices.length,
      // An unpaired page still belongs to one half of the spread, and the set
      // is the only element that can place it there for every page template.
      "data-page-side":
        pageIndices.length === 1 ? getSide(pageIndices[0]) : undefined,
      "data-rail-slot": getRailSlotName(slot),
      "data-reading-direction": readingDirection,
      "data-view-mode": viewMode,
      style: pageSetStyle,
    };

    const pageInstances =
      spreadIndex === undefined
        ? null
        : pageIndices.map((index) => {
            const page = pages[index];
            const layout = getLayout(index);
            const side = getSide(index);

            const slotPage = getSlotPage(index, pageCount, {
              endPages,
              startPages,
            });

            const pendingStatus =
              slotPage === undefined && page === undefined
                ? getPendingPageStatus(
                    getPageResolveStatus(resolveStore, index)
                  )
                : undefined;

            let pageInstance: ReactNode;

            if (slotPage !== undefined) {
              // A slot page renders content of its own, so the rail only
              // places it in the spread.
              pageInstance = (
                <ViewerSlotProvider
                  count={slotPage.count}
                  position={slotPage.position}
                  side={side}
                  slot={slotPage.slot}
                >
                  {slotPage.page}
                </ViewerSlotProvider>
              );
            } else if (page === undefined) {
              // The page keeps its place in the spread while its metadata is
              // still being resolved.
              pageInstance = (
                <ViewportPendingPageProvider value={pendingStatus ?? "pending"}>
                  {renderPendingPage === undefined ? (
                    <ViewportPendingPage data-page-side={side} />
                  ) : (
                    renderPendingPage(index)
                  )}
                </ViewportPendingPageProvider>
              );
            } else {
              const imageKey = getPageImageKey(index, page);
              const loadState = pageLoadStates.get(imageKey);
              pageInstance = (
                <ViewportPageInstance
                  error={loadState?.error}
                  image={pageImages.get(imageKey)}
                  index={index}
                  layout={layout}
                  page={page}
                  renderPage={renderPage}
                  retryPage={retryPage}
                  side={side}
                  status={loadState?.status ?? "idle"}
                >
                  {pageTemplate}
                </ViewportPageInstance>
              );
            }

            if (pageSlotTemplate === undefined) {
              return <Fragment key={index}>{pageInstance}</Fragment>;
            }

            // oxlint-disable-next-line react/no-clone-element -- The page slot is a public layout template instantiated for each visible page.
            return cloneElement(
              pageSlotTemplate,
              {
                "data-page-layout": layout,
                "data-page-side": side,
                "data-page-slot": slotPage?.slot,
                "data-page-status": pendingStatus,
                "data-slot-page": slotPage?.position,
                "data-slot-page-count": slotPage?.count,
                "data-view-mode": viewMode,
                key: index,
              },
              pageInstance
            );
          });

    if (pageSetTemplate === undefined) {
      return (
        <ViewportPageSet key={pageSetKeys[slot]} {...pageSetProps}>
          {pageInstances}
        </ViewportPageSet>
      );
    }

    // oxlint-disable-next-line react/no-clone-element -- The page set is a public layout template instantiated for each rail slot.
    return cloneElement(
      pageSetTemplate,
      { ...pageSetProps, key: pageSetKeys[slot] },
      pageInstances
    );
  });

  const trackStyle: CustomPropertyStyle = {
    ...trackTemplate?.props.style,
    "--pcv-drag-offset": `${dragOffset}px`,
  };

  const trackProps: Partial<ViewportTrackProps> = {
    "data-dragging": isDragging || undefined,
    "data-slide-direction": slideDirection,
    "data-transition-state": transitionState,
    onTransitionEnd: (event: ReactTransitionEvent<HTMLDivElement>) => {
      trackTemplate?.props.onTransitionEnd?.(event);
      onTransitionEnd(event);
    },
    style: trackStyle,
  };

  if (trackTemplate === undefined) {
    return <ViewportTrack {...trackProps}>{pageSets}</ViewportTrack>;
  }

  // oxlint-disable-next-line react/no-clone-element -- The track is a public layout template filled by the managed rail.
  return cloneElement(trackTemplate, trackProps, pageSets);
};
