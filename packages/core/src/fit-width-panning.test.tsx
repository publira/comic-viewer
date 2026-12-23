import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useViewportZoom } from "./use-viewport-zoom";
import { ViewerProvider } from "./viewer-context";
import type { ReadingDirection } from "./viewer-context";
import { Viewport } from "./viewport";
import { CurrentIndexIndicator } from "./viewport-test-components";
import {
  MockResizeObserver,
  pages,
  setPageLayout,
  setViewportRect,
} from "./viewport-test-helpers";

/** Renders a page fitted to the width of a viewport of 100 by 100. */
const renderFitWidth = (
  pageHeight: number,
  readingDirection: ReadingDirection = "rtl"
) => {
  const { container } = render(
    <ViewerProvider
      initialIndex={1}
      initialPageFitMode="width"
      initialReadingDirection={readingDirection}
      initialViewMode="single"
      pages={pages}
    >
      <Viewport />
      <CurrentIndexIndicator />
    </ViewerProvider>
  );

  const viewport = container.querySelector<HTMLDivElement>(".pcv-viewport");

  const pageSet = container.querySelector<HTMLDivElement>(
    '.pcv-viewport-page-set[data-rail-slot="current"]'
  );

  if (viewport === null || pageSet === null) {
    throw new Error("The current page set was not rendered.");
  }

  setPageLayout(viewport, pageSet, 100, pageHeight);
  setViewportRect(viewport);
  act(() => {
    MockResizeObserver.trigger(100);
  });

  return { pageSet, viewport };
};

const swipe = (viewport: HTMLElement, clientX: number, clientY: number) => {
  fireEvent.touchStart(viewport, { touches: [{ clientX: 50, clientY: 50 }] });
  fireEvent.touchMove(viewport, { touches: [{ clientX, clientY }] });
  fireEvent.touchEnd(viewport, { changedTouches: [{ clientX, clientY }] });
};

const pressMouse = (viewport: HTMLElement, clientX: number, clientY: number) =>
  fireEvent.pointerDown(viewport, {
    clientX,
    clientY,
    button: 0,
    isPrimary: true,
    pointerId: 1,
    pointerType: "mouse",
  });

describe(`${useViewportZoom.name} on a page fitted to the width`, () => {
  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", MockResizeObserver);
    MockResizeObserver.reset();
  });

  it("pans with a vertical mouse drag and stops at the edges of the page", () => {
    const { pageSet, viewport } = renderFitWidth(200);

    expect(viewport).toHaveAttribute("data-pannable", "true");

    pressMouse(viewport, 95, 50);
    fireEvent.pointerMove(viewport, {
      clientX: 90,
      clientY: -200,
      pointerId: 1,
    });

    expect(viewport).toHaveAttribute("data-panning", "true");
    expect(pageSet).toHaveStyle("--pcv-pan-x: 0px");
    expect(pageSet).toHaveStyle("--pcv-pan-y: -50px");

    fireEvent.pointerUp(viewport, { pointerId: 1 });
    fireEvent.click(viewport, { clientX: 90 });

    expect(screen.getByTestId("current-index")).toHaveTextContent("1");
  });

  it("still turns the page from an edge click", () => {
    const { viewport } = renderFitWidth(200);

    pressMouse(viewport, 95, 50);
    fireEvent.pointerUp(viewport, { pointerId: 1 });
    fireEvent.click(viewport, { clientX: 95 });

    expect(screen.getByTestId("current-index")).toHaveTextContent("0");
  });

  it.each([
    ["rtl", "2"],
    ["ltr", "0"],
  ] as const)(
    "pans on a vertical swipe and turns the page on a horizontal one in %s",
    (readingDirection, turnedIndex) => {
      const { pageSet, viewport } = renderFitWidth(200, readingDirection);

      swipe(viewport, 60, 20);

      expect(pageSet).toHaveStyle("--pcv-pan-y: -30px");
      expect(screen.getByTestId("current-index")).toHaveTextContent("1");

      swipe(viewport, 150, 60);

      expect(screen.getByTestId("current-index")).toHaveTextContent(
        turnedIndex
      );
      // The page slides away from where it was read to.
      expect(pageSet).toHaveStyle("--pcv-pan-y: -30px");
    }
  );

  it("pans with the wheel until the page ends", () => {
    const { pageSet, viewport } = renderFitWidth(200);

    expect(fireEvent.wheel(viewport, { deltaY: 30 })).toBeFalsy();
    expect(pageSet).toHaveStyle("--pcv-pan-y: -30px");

    expect(fireEvent.wheel(viewport, { deltaY: 30 })).toBeFalsy();
    expect(pageSet).toHaveStyle("--pcv-pan-y: -50px");

    expect(fireEvent.wheel(viewport, { deltaY: 30 })).toBeTruthy();
  });

  it("leaves a pinch on a trackpad to the browser", () => {
    const { viewport } = renderFitWidth(200);

    expect(
      fireEvent.wheel(viewport, { ctrlKey: true, deltaY: 30 })
    ).toBeTruthy();
  });

  it("leaves vertical gestures to the document while the page fits", () => {
    const { pageSet, viewport } = renderFitWidth(80);

    expect(viewport).not.toHaveAttribute("data-pannable");
    expect(fireEvent.wheel(viewport, { deltaY: 30 })).toBeTruthy();

    swipe(viewport, 50, 20);

    expect(pageSet).toHaveStyle("--pcv-pan-y: 0px");
  });
});
