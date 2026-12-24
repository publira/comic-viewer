"use client";

import { usePageSet } from "#components/page-set-context";

/** The page the reader fails once, held to the length of the document. */
const UNRELIABLE_PAGE_NUMBER = 7;

export const UnreliablePageNumber = () => {
  const { pages } = usePageSet();

  return <span>{Math.min(UNRELIABLE_PAGE_NUMBER, pages.readable.length)}</span>;
};
