"use client";

import { usePageSet } from "#components/page-set-context";

/** Explains the index the selected pages are paired from. */
export const SpreadStartNotes = () => {
  const { spreadStartIndex } = usePageSet();

  return (
    <>
      the <code>{spreadStartIndex}</code> used here leaves{" "}
      {spreadStartIndex === 1
        ? "the first page on its own as a cover and pairs the pages that follow it."
        : `each of the first ${spreadStartIndex} pages on its own, the cover among them, and pairs the pages from page ${spreadStartIndex + 1} on. Two of those share a drawing, and counting from another page would tear it apart.`}
    </>
  );
};
