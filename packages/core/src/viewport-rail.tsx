import { cloneElement, Fragment, useState } from "react";
import type {
  ReactElement,
  ReactNode,
  TransitionEvent as ReactTransitionEvent,
} from "react";

import type { CustomPropertyStyle } from "./custom-property-style";
import { getPageResolveStatus, usePageResolveStore } from "./page-source";
import type { PageResolveStatus } from "./page-source";
import { isSpreadPage } from "./page-spread";
import type { SpreadPageList } from "./page-spread";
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

/** The React key a page set of the rail is rendered under, and its slot pages. */
interface PageSetKey {
  key: string;
  slotPageIndices: readonly number[];
}

/** The rail's sets, the one on screen first, as the slot pages are claimed. */
const CLAIM_ORDER = [1, 0, 2] as const;

/**
 * The React key of each page set of the rail, in the order of `pageIndices`.
 *
 * A set is keyed by its place in the rail, except a set holding a slot page.
 * The rail regroups its pages whenever the view mode changes or a page turns,
 * and a page moved into a set under another key is a page React mounts anew:
 * a slot page holds whatever its author put on it, such as a form or an open
 * dialog, so it would lose that state with the move. A set holding a slot page
 * therefore takes over the key of the set that held one of its slot pages in
 * `previous`, the render before this one, so the page keeps its fiber wherever
 * in the rail it goes.
 *
 * A slot page can be in two sets at once, and two slot pages can share a set,
 * so a set may find several keys to take over. The set on screen chooses first,
 * and every set prefers the key of the set that was on screen: that is the
 * instance the reader could have changed. A set whose slot pages no set held
 * takes a key of their own.
 *
 * A key goes to one set, so when a regrouping splits a spread of two slot
 * pages or brings two slot pages together into one, only one of them can keep
 * its fiber. On a split, the one that stays on screen does. On a merge, the one
 * that was on screen does. The other is mounted anew.
 */
const getPageSetKeys = (
  previous: readonly PageSetKey[],
  pageIndices: readonly (readonly number[])[],
  isSlotPage: (index: number) => boolean
): PageSetKey[] => {
  const claimed = new Set<string>();

  const keys: PageSetKey[] = pageIndices.map((_, slot) => ({
    key: `rail-${slot}`,
    slotPageIndices: [],
  }));

  for (const slot of CLAIM_ORDER) {
    const slotPageIndices = (pageIndices[slot] ?? []).filter(isSlotPage);

    if (slotPageIndices.length === 0) {
      continue;
    }

    const held = new Set(slotPageIndices);

    const heldBefore = CLAIM_ORDER.flatMap((previousSlot) => {
      const set = previous[previousSlot];

      return set?.slotPageIndices.some((index) => held.has(index))
        ? [set.key]
        : [];
    });

    const key = [
      ...heldBefore,
      ...slotPageIndices.map((index) => `slot-page-${index}`),
    ].find((candidate) => !claimed.has(candidate));

    if (key !== undefined) {
      claimed.add(key);
      keys[slot] = { key, slotPageIndices };
    }
  }

  return keys;
};

const isSamePageSetKeys = (
  a: readonly PageSetKey[],
  b: readonly PageSetKey[]
): boolean =>
  a.length === b.length &&
  a.every(
    (set, slot) =>
      set.key === b[slot]?.key &&
      set.slotPageIndices.join(",") === b[slot]?.slotPageIndices.join(",")
  );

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
  spreadPages: SpreadPageList;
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
  spreadPages,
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
      ? getPageSide(index, spreadStartIndex, readingDirection, spreadPages)
      : undefined;

  // A spread page reports its layout in both view modes, because it is the
  // width of two pages whether or not the other one is on screen.
  const getLayout = (index: number): "spread" | undefined =>
    isSpreadPage(index, spreadPages) ? "spread" : undefined;

  const pageIndicesBySlot = railSpreadIndices.map((spreadIndex) =>
    spreadIndex === undefined ? [] : getPageIndices(spreadIndex)
  );

  const isSlotPage = (index: number): boolean =>
    getSlotPage(index, pageCount, { endPages, startPages }) !== undefined;

  // The keys of the previous render are what a regrouped set takes over, so
  // they are kept from one render to the next.
  const [previousPageSetKeys, setPreviousPageSetKeys] = useState<
    readonly PageSetKey[]
  >(() => getPageSetKeys([], pageIndicesBySlot, isSlotPage));

  const pageSetKeys = getPageSetKeys(
    previousPageSetKeys,
    pageIndicesBySlot,
    isSlotPage
  );

  if (!isSamePageSetKeys(pageSetKeys, previousPageSetKeys)) {
    setPreviousPageSetKeys(pageSetKeys);
  }

  // Focusing a control of the spread sliding away would scroll the viewport.
  const isSlidingAway =
    transitionState === "active" && slideDirection !== undefined;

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
      inert: slot !== 1 || isSlidingAway,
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
        <ViewportPageSet key={pageSetKeys[slot]?.key} {...pageSetProps}>
          {pageInstances}
        </ViewportPageSet>
      );
    }

    // oxlint-disable-next-line react/no-clone-element -- The page set is a public layout template instantiated for each rail slot.
    return cloneElement(
      pageSetTemplate,
      { ...pageSetProps, key: pageSetKeys[slot]?.key },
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
