"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import styles from "./resizable-reader.module.css";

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
    <div className={styles.root}>
      <div className={styles.controls}>
        <fieldset className={styles.widths}>
          <legend className={styles.legend}>Reader width</legend>
          {widthOptions.map((option) => (
            <label className={styles.option} key={option ?? "available"}>
              <input
                checked={option === width}
                name="reader-width"
                onChange={() => setWidth(option)}
                type="radio"
                value={option ?? "available"}
              />
              {option === null ? "Available width" : `${option} px`}
            </label>
          ))}
        </fieldset>
        <output className={styles.status}>
          Container: {measuredWidth ?? "…"} px,{" "}
          {/* The view mode the viewer reports decides which of the two shows. */}
          <span className={styles.single}>single-page view</span>
          <span className={styles.double}>double-page view</span>
        </output>
      </div>
      <div
        className={styles.container}
        ref={containerRef}
        style={{ maxWidth: width ?? undefined }}
      >
        {children}
      </div>
    </div>
  );
};
