import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { usePageTurn } from "./use-page-turn";
import { useViewerContext, ViewerProvider } from "./viewer-context";
import { Viewport } from "./viewport";
import { CurrentIndexIndicator } from "./viewport-test-components";
import type { FakeResponse, MockFetch } from "./viewport-test-helpers";
import {
  MockResizeObserver,
  mockPageImages,
  pages,
  pressViewportKey,
} from "./viewport-test-helpers";

/** Stands in for a slider that scrubs to a position and is released there. */
const ScrubControls = ({ position }: { position: number }) => {
  const { goTo, setScrubPosition } = useViewerContext();

  return (
    <>
      <button onClick={() => setScrubPosition(position)} type="button">
        Scrub
      </button>
      <button
        onClick={() => {
          setScrubPosition(null);
          goTo(Math.round(position));
        }}
        type="button"
      >
        Release
      </button>
    </>
  );
};

/** Renders a left-to-right single-page viewport one hundred pixels wide. */
const renderScrubbedViewport = (position: number) => {
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(100);

  const { container } = render(
    <ViewerProvider pages={pages} initialReadingDirection="ltr">
      <Viewport />
      <CurrentIndexIndicator />
      <ScrubControls position={position} />
    </ViewerProvider>
  );

  const viewport = container.querySelector(".pcv-viewport");
  const track = container.querySelector(".pcv-viewport-track");

  if (viewport === null || track === null) {
    throw new Error("The viewport rail was not rendered.");
  }

  return { track, viewport };
};

describe(usePageTurn, () => {
  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", MockResizeObserver);
    MockResizeObserver.reset();
  });

  it("waits for the incoming page image before starting a slide", async () => {
    // eslint-disable-next-line promise/avoid-new -- The unresolved promise models an in-flight image request.
    const pendingResponse = new Promise<FakeResponse>(() => {});

    const { restore } = mockPageImages({
      fetch: (url) =>
        url === "page1.png"
          ? Promise.resolve({
              arrayBuffer: () => Promise.resolve(new ArrayBuffer(1)),
              ok: true,
            })
          : pendingResponse,
    });

    try {
      const { container } = render(
        <ViewerProvider pages={pages} initialReadingDirection="ltr">
          <Viewport />
        </ViewerProvider>
      );

      const viewport = container.querySelector(".pcv-viewport");

      expect(viewport).not.toBeNull();

      if (viewport === null) {
        return;
      }

      await waitFor(() => {
        expect(screen.getByLabelText("Page 1")).not.toHaveAttribute(
          "aria-busy"
        );
      });

      pressViewportKey("ArrowRight");

      expect(viewport).toHaveAttribute("data-transition-state", "waiting");
      expect(screen.getByLabelText("Page 2")).toHaveAttribute(
        "aria-busy",
        "true"
      );
    } finally {
      restore();
    }
  });

  it("drags the rail along with a scrub instead of turning the page", () => {
    const { restore } = mockPageImages();

    try {
      const { track, viewport } = renderScrubbedViewport(1.25);

      fireEvent.click(screen.getByRole("button", { name: "Scrub" }));

      // The spread the scrub has passed takes the current slot, and the rail
      // is a quarter of the way to the one after it.
      expect(viewport).toHaveAttribute("data-transition-state", "idle");
      expect(
        viewport.querySelector('[data-rail-slot="current"]')
      ).toContainElement(screen.getByLabelText("Page 2"));
      expect(track).toHaveStyle("--pcv-drag-offset: -25px");
      expect(screen.getByTestId("current-index")).toHaveTextContent("0");
    } finally {
      restore();
      vi.restoreAllMocks();
    }
  });

  it("settles a released scrub from where it left the rail", () => {
    const { restore } = mockPageImages();

    try {
      const { track, viewport } = renderScrubbedViewport(1.75);

      fireEvent.click(screen.getByRole("button", { name: "Scrub" }));
      fireEvent.click(screen.getByRole("button", { name: "Release" }));

      // The turn to the spread nearest the thumb starts from the drag offset
      // the scrub left, and does not stop to wait for images the scrub has
      // already had on screen.
      expect(screen.getByTestId("current-index")).toHaveTextContent("2");
      expect(viewport).toHaveAttribute("data-transition-state", "prepared");
      expect(track).toHaveStyle("--pcv-drag-offset: -75px");
    } finally {
      restore();
      vi.restoreAllMocks();
    }
  });

  it("does not remain waiting when the incoming page image fails", () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi.fn<MockFetch>().mockRejectedValue(new Error("Image unavailable"))
    );

    try {
      const { container } = render(
        <ViewerProvider pages={pages} initialReadingDirection="ltr">
          <Viewport />
        </ViewerProvider>
      );

      const viewport = container.querySelector(".pcv-viewport");

      if (viewport === null) {
        throw new Error("The viewport was not rendered.");
      }

      pressViewportKey("ArrowRight");

      expect(viewport).toHaveAttribute("data-transition-state", "waiting");

      act(() => {
        vi.advanceTimersByTime(1200);
      });

      expect(viewport).not.toHaveAttribute("data-transition-state", "waiting");
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  });

  it("renders four pcv-page elements while double-page spreads slide", async () => {
    const { restore } = mockPageImages();

    try {
      const { container } = render(
        <ViewerProvider pages={pages} initialReadingDirection="ltr">
          <Viewport />
        </ViewerProvider>
      );

      act(() => {
        MockResizeObserver.trigger(1024);
      });
      await waitFor(() => {
        expect(container.querySelectorAll("canvas")).toHaveLength(4);
      });

      pressViewportKey("ArrowRight");

      await waitFor(() => {
        expect(
          container.querySelectorAll(
            '[data-rail-slot="current"] .pcv-page, [data-rail-slot="next"] .pcv-page'
          )
        ).toHaveLength(4);
        expect(
          container.querySelector('[data-rail-slot="current"]')
        ).toHaveAttribute("data-page-count", "2");
      });
    } finally {
      restore();
    }
  });

  it("regroups the page being read without turning the page", () => {
    const { container } = render(
      <ViewerProvider initialIndex={1} pages={pages}>
        <Viewport />
        <CurrentIndexIndicator />
      </ViewerProvider>
    );

    const viewport = container.querySelector(".pcv-viewport");

    for (const [width, index, pageCount] of [
      [600, "1", "1"],
      [1024, "0", "2"],
      [600, "1", "1"],
    ] as const) {
      act(() => {
        MockResizeObserver.trigger(width);
      });

      expect(screen.getByTestId("current-index")).toHaveTextContent(index);
      expect(viewport).toHaveAttribute("data-page-count", pageCount);
      expect(viewport).toHaveAttribute("data-transition-state", "idle");
    }
  });

  it("skips the slide when reduced motion is requested", () => {
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: true }));

    try {
      const { container } = render(
        <ViewerProvider pages={pages} initialReadingDirection="ltr">
          <Viewport />
        </ViewerProvider>
      );

      const viewport = container.querySelector(".pcv-viewport");

      expect(viewport).not.toBeNull();

      if (viewport === null) {
        return;
      }

      pressViewportKey("ArrowRight");

      expect(viewport).toHaveAttribute("data-transition-state", "idle");
      expect(viewport).not.toHaveAttribute("data-slide-direction");
      expect(
        viewport.querySelector('[data-rail-slot="current"]')
      ).toContainElement(screen.getByLabelText("Page 2"));
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it.each([
    ["LTR", "ltr", -80, 1],
    ["RTL", "rtl", 80, 1],
  ] as const)(
    "continues a qualifying %s swipe from its drag offset into the page turn",
    (label, initialReadingDirection, movement, expectedIndex) => {
      vi.useFakeTimers();
      const animationFrames: FrameRequestCallback[] = [];
      vi.stubGlobal(
        "fetch",
        vi.fn<MockFetch>().mockRejectedValue(new Error("Image unavailable."))
      );
      vi.stubGlobal(
        "requestAnimationFrame",
        // oxlint-disable-next-line promise/prefer-await-to-callbacks -- The test deliberately captures animation-frame callbacks for manual execution.
        vi.fn((callback: FrameRequestCallback) => {
          animationFrames.push(callback);

          return animationFrames.length;
        })
      );
      vi.stubGlobal("cancelAnimationFrame", vi.fn());

      try {
        const { container } = render(
          <ViewerProvider
            pages={pages}
            initialReadingDirection={initialReadingDirection}
            initialViewMode="single"
          >
            <Viewport />
            <CurrentIndexIndicator />
          </ViewerProvider>
        );

        const viewport = container.querySelector(".pcv-viewport");
        const track = container.querySelector(".pcv-viewport-track");

        if (viewport === null || track === null) {
          throw new Error(`${label} viewport rail was not rendered.`);
        }

        fireEvent.touchStart(viewport, {
          touches: [{ clientX: 200 }],
        });
        fireEvent.touchMove(viewport, {
          touches: [{ clientX: 200 + movement }],
        });
        fireEvent.touchEnd(viewport, {
          changedTouches: [{ clientX: 200 + movement }],
          touches: [],
        });

        expect(screen.getByTestId("current-index")).toHaveTextContent(
          String(expectedIndex)
        );
        expect(viewport).toHaveAttribute("data-transition-state", "waiting");
        expect(track).toHaveStyle(`--pcv-drag-offset: ${movement}px`);

        act(() => {
          vi.advanceTimersByTime(1200);
        });
        act(() => {
          animationFrames.shift()?.(0);
        });

        expect(viewport).toHaveAttribute("data-transition-state", "active");
        expect(track).toHaveStyle("--pcv-drag-offset: 0px");
      } finally {
        vi.useRealTimers();
        vi.unstubAllGlobals();
      }
    }
  );
});
