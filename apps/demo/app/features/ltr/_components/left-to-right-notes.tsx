"use client";

import { usePageSet } from "#components/page-set-context";

/** Says what the direction means for the pages on screen. */
export const LeftToRightNotes = () => {
  const { pages, readingDirection } = usePageSet();

  return (
    <>
      {pages.readable.length % 2 === 1 &&
        "The last page of this sample has no page to face, and it keeps the half a spread starts on. "}
      {readingDirection === "ltr" &&
        "The selected pages were drawn to be read this way, so the other examples turn them in this direction as well."}
    </>
  );
};
