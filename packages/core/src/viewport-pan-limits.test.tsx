import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getViewportPanLimits } from "./viewport-pan-limits";

/** Gives an element the box it would be laid out in. */
const setRect = (element: Element | null, rect: DOMRect) => {
  if (element === null) {
    throw new Error("The element was not rendered.");
  }

  vi.spyOn(element, "getBoundingClientRect").mockReturnValue(rect);
};

/** Renders `children` as the spread on screen in a viewport of 100 by 100. */
const renderSpread = (
  children: ReactNode,
  pageSetRect = new DOMRect(0, 0, 100, 100)
) => {
  render(
    <div id="viewport">
      <div className="pcv-viewport-page-set" data-rail-slot="current">
        {children}
      </div>
    </div>
  );

  const viewport = document.querySelector<HTMLElement>("#viewport");
  const pageSet = document.querySelector<HTMLElement>(".pcv-viewport-page-set");

  if (viewport === null || pageSet === null) {
    throw new Error("The spread was not rendered.");
  }

  Object.defineProperties(viewport, {
    clientHeight: { value: 100 },
    clientWidth: { value: 100 },
  });
  Object.defineProperty(pageSet, "offsetWidth", { value: 100 });
  setRect(pageSet, pageSetRect);

  return viewport;
};

const pageWithCanvas = (
  <div id="page">
    <canvas className="pcv-page-canvas" />
  </div>
);

describe(getViewportPanLimits, () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("lets both edges of a centred page reach the viewport", () => {
    const viewport = renderSpread(pageWithCanvas);
    setRect(document.querySelector("canvas"), new DOMRect(-50, -100, 200, 300));

    expect(getViewportPanLimits(viewport, 1)).toStrictEqual({
      maxX: 50,
      maxY: 100,
      minX: -50,
      minY: -100,
    });
  });

  it("allows no travel on an axis where the image fits its wrapper", () => {
    const viewport = renderSpread(pageWithCanvas);
    setRect(document.querySelector("#page"), new DOMRect(0, 0, 100, 100));
    setRect(document.querySelector("canvas"), new DOMRect(30, 0, 40, 100));

    expect(getViewportPanLimits(viewport, 2)).toStrictEqual({
      maxX: 0,
      maxY: 50,
      minX: 0,
      minY: -50,
    });
  });

  it("travels only toward the clipped edge of an unpaired page", () => {
    const viewport = renderSpread(pageWithCanvas);
    setRect(document.querySelector("canvas"), new DOMRect(-30, 10, 80, 80));

    expect(getViewportPanLimits(viewport, 1)).toStrictEqual({
      maxX: 30,
      maxY: 0,
      minX: 0,
      minY: 0,
    });
  });

  it("measures the same limits while the spread is panned and zoomed", () => {
    // Twice the size, moved by 20 to the right and 10 down.
    const viewport = renderSpread(
      pageWithCanvas,
      new DOMRect(-30, -40, 200, 200)
    );

    setRect(
      document.querySelector("canvas"),
      new DOMRect(-130, -240, 400, 600)
    );

    expect(getViewportPanLimits(viewport, 1)).toStrictEqual({
      maxX: 50,
      maxY: 100,
      minX: -50,
      minY: -100,
    });
  });

  it("reaches the content a custom page overflows with, but not what it clips", () => {
    const viewport = renderSpread(
      <div id="page">
        <p id="text" />
        <div id="scroller" style={{ overflow: "auto" }}>
          <p id="clipped" />
        </div>
      </div>
    );

    setRect(document.querySelector("#page"), new DOMRect(0, 0, 100, 100));
    setRect(document.querySelector("#text"), new DOMRect(0, -20, 100, 140));
    setRect(document.querySelector("#scroller"), new DOMRect(0, 0, 100, 100));
    setRect(document.querySelector("#clipped"), new DOMRect(0, 0, 100, 900));

    expect(getViewportPanLimits(viewport, 1)).toStrictEqual({
      maxX: 0,
      maxY: 20,
      minX: 0,
      minY: -20,
    });
  });
});
