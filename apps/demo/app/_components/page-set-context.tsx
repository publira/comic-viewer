"use client";

import { useSearchParams } from "next/navigation";
import { createContext, Suspense, use } from "react";
import type { ReactNode } from "react";

import { defaultPageSet, getPageSet } from "./page-sets";
import type { PageSet } from "./page-sets";

const PageSetContext = createContext<PageSet>(defaultPageSet);

/** The page set the URL names, for an example to show and a link to carry on. */
export const usePageSet = (): PageSet => use(PageSetContext);

interface PageSetProviderProps {
  children: ReactNode;
}

const SelectedPageSetProvider = ({ children }: PageSetProviderProps) => {
  const pageSet = getPageSet(useSearchParams());

  return <PageSetContext value={pageSet}>{children}</PageSetContext>;
};

/**
 * Reads the page set from the URL. The pages are prerendered, without a query
 * to read, so the HTML holds the default set as the fallback. The browser
 * renders the selected set in its place instead of hydrating the default one,
 * which would start to load pages nobody asked for.
 */
export const PageSetProvider = ({ children }: PageSetProviderProps) => (
  <Suspense fallback={children}>
    <SelectedPageSetProvider>{children}</SelectedPageSetProvider>
  </Suspense>
);
