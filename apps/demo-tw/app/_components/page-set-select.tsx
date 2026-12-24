"use client";

import { usePathname } from "next/navigation";
import { useId } from "react";
import type { ChangeEvent } from "react";

import { getFixedPagesReason } from "./demo-routes";
import { usePageSet } from "./page-set-context";
import { pageSets, withPageSet } from "./page-sets";

/** Adds the choice to the history, where Next.js reads the change back from. */
const handleChange = ({ target }: ChangeEvent<HTMLSelectElement>) => {
  const pageSet = pageSets.find(({ id }) => id === target.value);

  if (pageSet !== undefined) {
    window.history.pushState(
      null,
      "",
      withPageSet(window.location.href, pageSet)
    );
  }
};

/**
 * Chooses the pages every image example shows. An example with pages of its own
 * keeps the choice in view, and says why it does not follow it.
 */
export const PageSetSelect = () => {
  const pathname = usePathname();
  const pageSet = usePageSet();
  const selectId = useId();
  const reasonId = useId();
  const fixedPagesReason = getFixedPagesReason(pathname);
  const isFixed = fixedPagesReason !== undefined;

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
      <label className="font-semibold" htmlFor={selectId}>
        Page set
      </label>
      <select
        aria-describedby={isFixed ? reasonId : undefined}
        // Firefox would otherwise put back the choice made before a reload.
        autoComplete="off"
        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-950 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        disabled={isFixed}
        id={selectId}
        onChange={handleChange}
        value={pageSet.id}
      >
        {pageSets.map(({ id, label }) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
      {isFixed && (
        <p className="max-w-64 leading-5" id={reasonId}>
          {fixedPagesReason}
        </p>
      )}
    </div>
  );
};
