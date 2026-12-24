"use client";

import type { ReadingDirection } from "@publira/comic-viewer";
import type { ComponentType } from "react";

import { usePageSet } from "./page-set-context";
import type { PageLists } from "./page-sets";

/** What a reader can ask of the page set. It declares the props it uses. */
interface PageSetReaderInput<TPages> {
  chapterLength: number;
  documentId: string;
  pages: TPages;
  readingDirection: ReadingDirection;
  spreadStartIndex: number;
}

interface PageSetReaderProps<TList extends keyof PageLists> {
  /** Names the document a reader saves its position under. */
  documentId?: string;
  /** The form of the pages this example is about. */
  list: TList;
  reader: ComponentType<PageSetReaderInput<PageLists[TList]>>;
}

/**
 * Hands the selected page set to the reader of an example. Another set is
 * another document, so the reader starts anew with it: at its first page or the
 * position saved for it, and in its own reading direction.
 */
export const PageSetReader = <TList extends keyof PageLists>({
  documentId = "sample",
  list,
  reader: Reader,
}: PageSetReaderProps<TList>) => {
  const pageSet = usePageSet();

  return (
    <Reader
      chapterLength={pageSet.chapterLength}
      documentId={`${documentId}${pageSet.documentIdSuffix}`}
      key={pageSet.id}
      pages={pageSet.pages[list]}
      readingDirection={pageSet.readingDirection}
      spreadStartIndex={pageSet.spreadStartIndex}
    />
  );
};
