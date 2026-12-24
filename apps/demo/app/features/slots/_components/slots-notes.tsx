"use client";

import { usePageSet } from "#components/page-set-context";

/** The status the first spread of the chapter shows. */
export const FirstSpreadStatus = () => {
  const { pages } = usePageSet();

  return <code>Pages 1-2 of {pages.slots.length}</code>;
};

/** Explains what the end pages face, which the length of the chapter decides. */
export const EndPagesNotes = () => {
  const { pages } = usePageSet();

  return (
    <span>
      {pages.slots.length % 2 === 1
        ? "At the other end the odd page count leaves the last page without a facing page, so the next-chapter card pairs with it and the side stories arrive on a spread of their own."
        : "At the other end the even page count leaves no page without a facing page, so the next-chapter card and the side stories face each other on a spread of their own."}
    </span>
  );
};
