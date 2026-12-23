import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useViewportZoom } from "./use-viewport-zoom";
import { ViewerProvider, useViewerContext } from "./viewer-context";
import { Viewport } from "./viewport";
import { CurrentIndexIndicator } from "./viewport-test-components";
import {
  MockResizeObserver,
  pages,
  setViewportRect,
} from "./viewport-test-helpers";

/** Reads the zoom scale a consumer sees, and offers the controls it can build. */
const ZoomControls = () => {
  const {
    goToNext,
    maxZoomScale,
    minZoomScale,
    resetZoom,
    setScrubPosition,
    setZoomScale,
    zoomScale,
  } = useViewerContext();

  return (
    <>
      <output data-testid="zoom-scale">{zoomScale}</output>
      <output data-testid="zoom-limits">
        {minZoomScale}-{maxZoomScale}
      </output>
      <button onClick={resetZoom} type="button">
        Reset zoom
      </button>
      <button onClick={() => setZoomScale(zoomScale * 2)} type="button">
        Zoom in
      </button>
      <button onClick={() => setZoomScale(zoomScale / 2)} type="button">
        Zoom out
      </button>
      <button
        onClick={() => setZoomScale(zoomScale * 2, { x: 75, y: 50 })}
        type="button"
      >
        Zoom in on the right half
      </button>
      <button onClick={() => setScrubPosition(2)} type="button">
        Start scrubbing
      </button>
      <button onClick={goToNext} type="button">
        Next page
      </button>
    </>
  );
};

/** Pinches the viewport apart to twice the distance the touches started at. */
const pinchToDoubleScale = (viewport: HTMLDivElement) => {
  fireEvent.touchStart(viewport, {
    touches: [
      { clientX: 100, clientY: 100 },
      { clientX: 200, clientY: 100 },
    ],
  });
  fireEvent.touchMove(viewport, {
    touches: [
      { clientX: 70, clientY: 100 },
      { clientX: 270, clientY: 100 },
    ],
  });
  fireEvent.touchEnd(viewport, {
    changedTouches: [{ clientX: 70, clientY: 100 }],
    touches: [{ clientX: 270, clientY: 100 }],
  });
};

describe(useViewportZoom, () => {
  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", MockResizeObserver);
    MockResizeObserver.reset();
  });

  it("pans an actual-size page with a pointer and keeps it within its bounds", () => {
    const { container } = render(
      <ViewerProvider pages={pages} initialPageFitMode="actual">
        <Viewport />
      </ViewerProvider>
    );

    const viewport = container.querySelector<HTMLDivElement>(".pcv-viewport");

    const pageSet = container.querySelector<HTMLDivElement>(
      '.pcv-viewport-page-set[data-rail-slot="current"]'
    );

    if (viewport === null || pageSet === null) {
      throw new Error("The current page set was not rendered.");
    }

    Object.defineProperties(viewport, {
      clientHeight: { configurable: true, value: 100 },
      clientWidth: { configurable: true, value: 100 },
    });
    Object.defineProperties(pageSet, {
      scrollHeight: { configurable: true, value: 400 },
      scrollWidth: { configurable: true, value: 300 },
    });

    fireEvent.pointerDown(viewport, {
      button: 0,
      clientX: 100,
      clientY: 100,
      isPrimary: true,
      pointerId: 1,
      pointerType: "mouse",
    });
    fireEvent.pointerMove(viewport, {
      clientX: -100,
      clientY: -300,
      pointerId: 1,
    });

    expect(viewport).toHaveAttribute("data-panning", "true");
    expect(pageSet).toHaveStyle("--pcv-pan-x: -100px");
    expect(pageSet).toHaveStyle("--pcv-pan-y: -150px");

    fireEvent.pointerUp(viewport, { pointerId: 1 });

    expect(viewport).not.toHaveAttribute("data-panning");
  });

  it("pans instead of turning pages on a touch gesture in a zoomed mode", () => {
    const { container } = render(
      <ViewerProvider
        pages={pages}
        initialIndex={1}
        initialPageFitMode="actual"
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

    Object.defineProperties(viewport, {
      clientHeight: { configurable: true, value: 100 },
      clientWidth: { configurable: true, value: 100 },
    });
    Object.defineProperties(pageSet, {
      scrollHeight: { configurable: true, value: 300 },
      scrollWidth: { configurable: true, value: 300 },
    });

    fireEvent.touchStart(viewport, {
      touches: [{ clientX: 200, clientY: 200 }],
    });
    fireEvent.touchMove(viewport, {
      touches: [{ clientX: 100, clientY: 120 }],
    });
    fireEvent.touchEnd(viewport);

    expect(pageSet).toHaveStyle("--pcv-pan-x: -100px");
    expect(pageSet).toHaveStyle("--pcv-pan-y: -80px");
    expect(screen.getByTestId("current-index")).toHaveTextContent("1");
  });

  it("zooms and pans with two touches without turning the page", () => {
    const { container } = render(
      <ViewerProvider pages={pages} initialIndex={1}>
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

    Object.defineProperties(viewport, {
      clientHeight: { configurable: true, value: 100 },
      clientWidth: { configurable: true, value: 100 },
    });
    Object.defineProperties(pageSet, {
      scrollHeight: { configurable: true, value: 100 },
      scrollWidth: { configurable: true, value: 100 },
    });

    fireEvent.touchStart(viewport, {
      touches: [
        { clientX: 100, clientY: 100 },
        { clientX: 200, clientY: 100 },
      ],
    });
    fireEvent.touchMove(viewport, {
      touches: [
        { clientX: 70, clientY: 100 },
        { clientX: 270, clientY: 100 },
      ],
    });

    expect(viewport).toHaveAttribute("data-panning", "true");
    expect(pageSet).toHaveStyle("--pcv-zoom-scale: 2");
    expect(pageSet).toHaveStyle("--pcv-pan-x: 20px");
    expect(screen.getByTestId("current-index")).toHaveTextContent("1");

    fireEvent.touchEnd(viewport, {
      changedTouches: [{ clientX: 70, clientY: 100 }],
      touches: [{ clientX: 270, clientY: 100 }],
    });

    expect(viewport).not.toHaveAttribute("data-panning");
  });

  it("returns to fit-to-width on a single-finger double tap", () => {
    const { container } = render(
      <ViewerProvider
        pages={pages}
        initialIndex={1}
        initialPageFitMode="actual"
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

    const tap = () => {
      fireEvent.touchStart(viewport, {
        touches: [{ clientX: 100, clientY: 100 }],
      });
      fireEvent.touchEnd(viewport, {
        changedTouches: [{ clientX: 100, clientY: 100 }],
        touches: [],
      });
    };

    tap();
    tap();

    expect(viewport).toHaveAttribute("data-page-fit-mode", "width");
    expect(pageSet).toHaveStyle("--pcv-zoom-scale: 1");

    setViewportRect(viewport);
    fireEvent.click(viewport, { clientX: 95 });

    expect(screen.getByTestId("current-index")).toHaveTextContent("0");
  });
});

/** Renders a reader whose spread is small enough for a pinch to zoom it. */
const renderZoomableViewport = () => {
  const { container } = render(
    <ViewerProvider pages={pages} initialIndex={1}>
      <Viewport />
      <ZoomControls />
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

  Object.defineProperties(viewport, {
    clientHeight: { configurable: true, value: 100 },
    clientWidth: { configurable: true, value: 100 },
  });
  Object.defineProperties(pageSet, {
    scrollHeight: { configurable: true, value: 100 },
    scrollWidth: { configurable: true, value: 100 },
  });

  return { pageSet, viewport };
};

describe("zoom scale on the viewer context", () => {
  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", MockResizeObserver);
    MockResizeObserver.reset();
  });

  it("rests at a scale of 1 before any gesture", () => {
    renderZoomableViewport();

    expect(screen.getByTestId("zoom-scale")).toHaveTextContent("1");
  });

  it("reports the scale a pinch leaves on the spread", () => {
    const { viewport } = renderZoomableViewport();

    pinchToDoubleScale(viewport);

    expect(screen.getByTestId("zoom-scale")).toHaveTextContent("2");
  });

  it("returns the spread to its resting position on resetZoom", () => {
    const { pageSet, viewport } = renderZoomableViewport();

    pinchToDoubleScale(viewport);
    fireEvent.click(screen.getByRole("button", { name: "Reset zoom" }));

    expect(screen.getByTestId("zoom-scale")).toHaveTextContent("1");
    expect(pageSet).toHaveStyle("--pcv-zoom-scale: 1");
    expect(pageSet).toHaveStyle("--pcv-pan-x: 0px");
    expect(pageSet).toHaveStyle("--pcv-pan-y: 0px");
  });

  it("leaves a spread reset by resetZoom unpannable again", () => {
    const { viewport } = renderZoomableViewport();

    pinchToDoubleScale(viewport);

    expect(viewport).toHaveAttribute("data-pannable", "true");

    fireEvent.click(screen.getByRole("button", { name: "Reset zoom" }));

    expect(viewport).not.toHaveAttribute("data-pannable");
  });

  it("drops the scale of a spread the reader turns away from", () => {
    const { viewport } = renderZoomableViewport();

    pinchToDoubleScale(viewport);
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));

    expect(screen.getByTestId("current-index")).toHaveTextContent("2");
    expect(screen.getByTestId("zoom-scale")).toHaveTextContent("1");
  });

  it("keeps the page fit mode on a double tap while double taps are disabled", () => {
    const { container } = render(
      <ViewerProvider pages={pages} initialPageFitMode="actual">
        <Viewport gestures={{ doubleTap: { enabled: false } }} />
      </ViewerProvider>
    );

    const viewport = container.querySelector<HTMLDivElement>(".pcv-viewport");

    if (viewport === null) {
      throw new Error("The viewport was not rendered.");
    }

    for (let tap = 0; tap < 2; tap += 1) {
      fireEvent.touchStart(viewport, {
        touches: [{ clientX: 100, clientY: 100 }],
      });
      fireEvent.touchEnd(viewport, {
        changedTouches: [{ clientX: 100, clientY: 100 }],
        touches: [],
      });
    }

    expect(viewport).toHaveAttribute("data-page-fit-mode", "actual");
  });
});

describe("setZoomScale on the viewer context", () => {
  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", MockResizeObserver);
    MockResizeObserver.reset();
  });

  it("zooms the spread about the centre of the viewport", () => {
    const { pageSet, viewport } = renderZoomableViewport();

    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));

    expect(screen.getByTestId("zoom-scale")).toHaveTextContent("2");
    expect(pageSet).toHaveStyle("--pcv-zoom-scale: 2");
    expect(pageSet).toHaveStyle("--pcv-pan-x: 0px");
    expect(viewport).toHaveAttribute("data-pannable", "true");
  });

  it("holds the scale within the limits the context reports", () => {
    renderZoomableViewport();

    expect(screen.getByTestId("zoom-limits")).toHaveTextContent("0.5-4");

    for (let step = 0; step < 3; step += 1) {
      fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    }

    expect(screen.getByTestId("zoom-scale")).toHaveTextContent("4");

    for (let step = 0; step < 4; step += 1) {
      fireEvent.click(screen.getByRole("button", { name: "Zoom out" }));
    }

    expect(screen.getByTestId("zoom-scale")).toHaveTextContent("0.5");
  });

  it("keeps the point under the focal point where it is", () => {
    const { pageSet, viewport } = renderZoomableViewport();
    setViewportRect(viewport);

    const zoomInOnRightHalf = screen.getByRole("button", {
      name: "Zoom in on the right half",
    });

    fireEvent.click(zoomInOnRightHalf);

    expect(pageSet).toHaveStyle("--pcv-pan-x: -25px");
    expect(pageSet).toHaveStyle("--pcv-pan-y: 0px");

    fireEvent.click(zoomInOnRightHalf);

    expect(pageSet).toHaveStyle("--pcv-zoom-scale: 4");
    expect(pageSet).toHaveStyle("--pcv-pan-x: -75px");
  });

  it("holds the pan offset within the bounds of the new scale", () => {
    const { pageSet, viewport } = renderZoomableViewport();
    setViewportRect(viewport);

    fireEvent.click(
      screen.getByRole("button", { name: "Zoom in on the right half" })
    );
    fireEvent.click(screen.getByRole("button", { name: "Zoom out" }));

    expect(pageSet).toHaveStyle("--pcv-zoom-scale: 1");
    expect(pageSet).toHaveStyle("--pcv-pan-x: 0px");
  });

  it("zooms on from the scale and offset a pinch left", () => {
    const { pageSet, viewport } = renderZoomableViewport();

    pinchToDoubleScale(viewport);
    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));

    expect(pageSet).toHaveStyle("--pcv-zoom-scale: 4");
    expect(pageSet).toHaveStyle("--pcv-pan-x: 40px");
  });

  it("ignores the call while a scrub is in progress", () => {
    const { viewport } = renderZoomableViewport();

    fireEvent.click(screen.getByRole("button", { name: "Start scrubbing" }));
    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));

    expect(screen.getByTestId("zoom-scale")).toHaveTextContent("1");
    expect(
      viewport.querySelector('.pcv-viewport-page-set[data-rail-slot="current"]')
    ).toHaveStyle("--pcv-zoom-scale: 1");
  });

  it("drops the scale it set once the reader turns the page", () => {
    renderZoomableViewport();

    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));

    expect(screen.getByTestId("current-index")).toHaveTextContent("2");
    expect(screen.getByTestId("zoom-scale")).toHaveTextContent("1");
  });
});
