"use client";

import { usePageSet } from "./page-set-context";

/** Explains how to turn the page, in the direction the pages are read in. */
export const PageTurnDirections = () => {
  const { readingDirection } = usePageSet();

  return (
    <span>
      {readingDirection === "rtl"
        ? "This comic reads from right to left. Click or tap the left edge for the next page and the right edge to go back. On a touchscreen, you can also drag the page to the right for the next one."
        : "This comic reads from left to right. Click or tap the right edge for the next page and the left edge to go back. On a touchscreen, you can also drag the page to the left for the next one."}
    </span>
  );
};

/** Names the keys that turn the page. */
export const KeyboardDirections = () => {
  const { readingDirection } = usePageSet();

  return (
    <span>
      {readingDirection === "rtl"
        ? "The left arrow key turns to the next page and the right arrow key goes back."
        : "The right arrow key turns to the next page and the left arrow key goes back."}
    </span>
  );
};
