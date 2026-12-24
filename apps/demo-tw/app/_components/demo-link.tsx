"use client";

import Link from "next/link";
import type { ComponentProps } from "react";

import { usePageSet } from "./page-set-context";
import { withPageSet } from "./page-sets";

interface DemoLinkProps extends Omit<ComponentProps<typeof Link>, "href"> {
  href: string;
}

/** Links to another page of this demo, and carries the page set along. */
export const DemoLink = ({ href, ...props }: DemoLinkProps) => (
  <Link {...props} href={withPageSet(href, usePageSet())} />
);
