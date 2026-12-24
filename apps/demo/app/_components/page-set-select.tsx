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
    <div className="demo-page-set">
      <label className="demo-page-set-label" htmlFor={selectId}>
        Page set
      </label>
      <select
        aria-describedby={isFixed ? reasonId : undefined}
        // Firefox would otherwise put back the choice made before a reload.
        autoComplete="off"
        className="demo-page-set-select"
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
        <p className="demo-page-set-reason" id={reasonId}>
          {fixedPagesReason}
        </p>
      )}
    </div>
  );
};
