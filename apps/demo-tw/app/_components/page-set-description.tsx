"use client";

import { usePageSet } from "./page-set-context";

/** Says what the pages on screen are good for. */
export const PageSetDescription = () => <span>{usePageSet().description}</span>;
