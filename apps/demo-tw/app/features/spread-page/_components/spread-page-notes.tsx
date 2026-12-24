"use client";

import { usePageSet } from "#components/page-set-context";

const useSpreadPageNumber = () => {
  const { pages } = usePageSet();

  return pages.spreadPage.findIndex(({ layout }) => layout === "spread") + 1;
};

/** The place of the landscape page in the document. */
export const SpreadPageNumber = () => <span>{useSpreadPageNumber()}</span>;

/** Explains how the pages around the landscape page pair. */
export const SpreadPageNeighboursNotes = () => {
  const spreadPageNumber = useSpreadPageNumber();

  return (
    <>
      {/* An odd number of pages before the spread leaves one unpaired. */}
      {spreadPageNumber % 2 === 0 &&
        `page ${spreadPageNumber - 1} is left facing the blank half before it and `}
      {`pages ${spreadPageNumber + 1} and ${spreadPageNumber + 2} pair again exactly as they would in print`}
    </>
  );
};
