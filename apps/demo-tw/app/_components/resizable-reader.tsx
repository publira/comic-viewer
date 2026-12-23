"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

/** The width a visitor gives the reader, or `null` for all there is. */
type ReaderWidth = number | null;

const widthOptions: readonly ReaderWidth[] = [null, 960, 640, 360];

interface ResizableReaderProps {
  children: ReactNode;
}

/**
 * Lets a visitor narrow the container of the reader inside it, and reports the
 * width and the view mode this leads to. The reader stays mounted throughout.
 */
export const ResizableReader = ({ children }: ResizableReaderProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<ReaderWidth>(null);
  const [measuredWidth, setMeasuredWidth] = useState<number | null>(null);

  useEffect(() => {
    const container = containerRef.current;

    if (container === null) {
      return;
    }

    const observer = new ResizeObserver(() => {
      setMeasuredWidth(container.offsetWidth);
    });

    observer.observe(container);

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <div className="group/reader flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <fieldset className="flex min-w-0 flex-wrap gap-x-4">
          <legend className="text-xs text-slate-600 dark:text-slate-400">
            Reader width
          </legend>
          {widthOptions.map((option) => (
            <label
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-semibold"
              key={option ?? "available"}
            >
              <input
                checked={option === width}
                className="accent-sky-600 dark:accent-sky-400"
                name="reader-width"
                onChange={() => setWidth(option)}
                type="radio"
                value={option ?? "available"}
              />
              {option === null ? "Available width" : `${option} px`}
            </label>
          ))}
        </fieldset>
        <output className="text-sm text-slate-600 tabular-nums dark:text-slate-300">
          Container: {measuredWidth ?? "…"} px,{" "}
          {/* The view mode the viewer reports decides which of the two shows. */}
          <span className="group-has-data-[view-mode=double]/reader:hidden">
            single-page view
          </span>
          <span className="hidden group-has-data-[view-mode=double]/reader:inline">
            double-page view
          </span>
        </output>
      </div>
      <div
        className="mx-auto flex w-full flex-col gap-6"
        ref={containerRef}
        style={{ maxWidth: width ?? undefined }}
      >
        {children}
      </div>
    </div>
  );
};
