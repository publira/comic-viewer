"use client";

import { usePageSet } from "./page-set-context";

interface PageSetPointsToCheckProps {
  className?: string;
}

/** Lists what to look at in the pages on screen, if they were drawn for it. */
export const PageSetPointsToCheck = ({
  className,
}: PageSetPointsToCheckProps) => {
  const { pointsToCheck } = usePageSet();

  if (pointsToCheck.length === 0) {
    return null;
  }

  return (
    <ul aria-label="What to look at" className={className}>
      {pointsToCheck.map((point) => (
        <li key={point}>{point}</li>
      ))}
    </ul>
  );
};
