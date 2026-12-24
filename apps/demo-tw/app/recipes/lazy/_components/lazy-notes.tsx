"use client";

import { usePageSet } from "#components/page-set-context";

/** The current page, and the four pages after it the viewer asks for. */
const FIRST_REQUEST_COUNT = 5;

/** How many pages the reader asks for at first, within its first chapter. */
export const FirstRequestCount = () => {
  const { chapterLength } = usePageSet();

  return <span>{Math.min(FIRST_REQUEST_COUNT, chapterLength)}</span>;
};

export const ChapterLength = () => <span>{usePageSet().chapterLength}</span>;
