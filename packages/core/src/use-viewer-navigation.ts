import { useCallback, useState } from "react";

import { clampInteger } from "./clamp-integer";
import type { SpreadPageList } from "./page-spread";
import type { ViewMode } from "./viewer-context";
import {
  getPreviousSpreadIndex,
  getSpreadIndex,
  getVisiblePageCount,
} from "./viewer-spreads";

interface UseViewerIndexOptions {
  controlledIndex: number | undefined;
  initialIndex: number | undefined;
  maxIndex: number;
  minIndex: number;
  onIndexChange: ((index: number) => void) | undefined;
}

interface ViewerIndex {
  currentIndex: number;
  goTo: (index: number) => void;
}

/**
 * Holds the reading position the way a reader setting is held: a controlled
 * index is mirrored, and `goTo` reports a change instead of writing it.
 */
export const useViewerIndex = ({
  controlledIndex,
  initialIndex,
  maxIndex,
  minIndex,
  onIndexChange,
}: UseViewerIndexOptions): ViewerIndex => {
  const [uncontrolledIndex, setUncontrolledIndex] = useState(() =>
    clampInteger(initialIndex ?? minIndex, minIndex, maxIndex)
  );

  const currentIndex = clampInteger(
    controlledIndex ?? uncontrolledIndex,
    minIndex,
    maxIndex
  );

  const goTo = useCallback(
    (index: number) => {
      const nextIndex = clampInteger(index, minIndex, maxIndex);

      if (nextIndex === currentIndex) {
        return;
      }

      if (controlledIndex === undefined) {
        setUncontrolledIndex(nextIndex);
      }

      onIndexChange?.(nextIndex);
    },
    [currentIndex, controlledIndex, maxIndex, minIndex, onIndexChange]
  );

  return { currentIndex, goTo };
};

interface UseSpreadPositionOptions {
  maxIndex: number;
  minIndex: number;
  pages: SpreadPageList;
  /** The page being read, which can be the facing page of a spread. */
  readingIndex: number;
  spreadStartIndex: number;
  viewMode: ViewMode;
}

/**
 * Returns the index the page being read is shown from: the page that opens its
 * spread in double-page mode, and the page itself otherwise. The page being
 * read is kept as it is, so returning to single pages shows it again.
 */
export const useSpreadPosition = ({
  maxIndex,
  minIndex,
  pages,
  readingIndex,
  spreadStartIndex,
  viewMode,
}: UseSpreadPositionOptions): number => {
  const [settled, setSettled] = useState<{
    readingIndex: number;
    spreadIndex: number;
    spreadStartIndex: number;
    viewMode: ViewMode;
  } | null>(null);

  const getNextIndex = (index: number): number =>
    index +
    getVisiblePageCount(viewMode, index, maxIndex, spreadStartIndex, pages);

  const isSameGrouping =
    settled !== null &&
    settled.spreadStartIndex === spreadStartIndex &&
    settled.viewMode === viewMode;

  // The spread is not looked up again as `pages` changes: a spread page
  // forgotten far behind the reader would shift the pages on screen. A page
  // resolved as a spread page no longer shares the set it was in, though.
  if (
    isSameGrouping &&
    settled.readingIndex === readingIndex &&
    readingIndex < getNextIndex(settled.spreadIndex)
  ) {
    return settled.spreadIndex;
  }

  // A turn from a settled spread lands on the page that opens the next one,
  // which a lookup could miss for the same forgotten spread page.
  const isPageTurn =
    isSameGrouping &&
    (readingIndex === getNextIndex(settled.spreadIndex) ||
      readingIndex ===
        getPreviousSpreadIndex(
          settled.spreadIndex,
          minIndex,
          spreadStartIndex,
          viewMode,
          pages
        ));

  const spreadIndex = isPageTurn
    ? readingIndex
    : getSpreadIndex(
        readingIndex,
        minIndex,
        maxIndex,
        spreadStartIndex,
        viewMode,
        pages
      );

  setSettled({ readingIndex, spreadIndex, spreadStartIndex, viewMode });

  return spreadIndex;
};

interface UseSpreadNavigationOptions extends ViewerIndex {
  maxIndex: number;
  minIndex: number;
  pages: SpreadPageList;
  spreadStartIndex: number;
  viewMode: ViewMode;
}

interface SpreadNavigation {
  goToNext: () => void;
  goToPrev: () => void;
}

/** Steps the reading position one spread forwards or backwards. */
export const useSpreadNavigation = ({
  currentIndex,
  goTo,
  maxIndex,
  minIndex,
  pages,
  spreadStartIndex,
  viewMode,
}: UseSpreadNavigationOptions): SpreadNavigation => {
  const goToNext = useCallback(() => {
    const nextIndex =
      currentIndex +
      getVisiblePageCount(
        viewMode,
        currentIndex,
        maxIndex,
        spreadStartIndex,
        pages
      );

    if (nextIndex <= maxIndex) {
      goTo(nextIndex);
    }
  }, [currentIndex, spreadStartIndex, goTo, maxIndex, pages, viewMode]);

  const goToPrev = useCallback(() => {
    const previousIndex = getPreviousSpreadIndex(
      currentIndex,
      minIndex,
      spreadStartIndex,
      viewMode,
      pages
    );

    if (previousIndex !== undefined) {
      goTo(previousIndex);
    }
  }, [currentIndex, spreadStartIndex, goTo, minIndex, pages, viewMode]);

  return { goToNext, goToPrev };
};

interface ScrubPosition {
  /** The position held within the navigable indices, or `null` while no scrub is in progress. */
  scrubPosition: number | null;
  setScrubPosition: (position: number | null) => void;
}

/** Holds where a scrub, such as a drag of PageProgressSlider, rests. */
export const useScrubPosition = (
  minIndex: number,
  maxIndex: number
): ScrubPosition => {
  const [scrubPosition, setScrubPosition] = useState<number | null>(null);

  return {
    scrubPosition:
      scrubPosition === null || !Number.isFinite(scrubPosition)
        ? null
        : Math.min(maxIndex, Math.max(minIndex, scrubPosition)),
    setScrubPosition,
  };
};
