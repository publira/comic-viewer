import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PageNavigation } from "./page-navigation";
import { Toolbar } from "./toolbar";
import { useViewerContext, ViewerProvider } from "./viewer-context";

const pages = [
  { id: "p1", src: "page1.png", title: "Page 1" },
  { id: "p2", src: "page2.png", title: "Page 2" },
  { id: "p3", src: "page3.png", title: "Page 3" },
];

/** Stands in for the viewport tap that reveals the shared reader controls. */
const ControlsToggle = () => {
  const { toggleControls } = useViewerContext();

  return (
    <button onClick={toggleControls} type="button">
      Toggle controls
    </button>
  );
};

const toggleControls = (): void => {
  fireEvent.click(screen.getByRole("button", { name: "Toggle controls" }));
};

/** Hidden controls carry no accessible name, so the class is the only handle. */
const getByClassName = (container: HTMLElement, name: string): HTMLElement => {
  const element = container.querySelector<HTMLElement>(`.${name}`);

  if (element === null) {
    throw new Error(`No element with the ${name} class was rendered.`);
  }

  return element;
};

const getToolbar = (container: HTMLElement): HTMLElement =>
  getByClassName(container, "pcv-toolbar");

describe(Toolbar, () => {
  it("renders the reading progress as a slider by default", () => {
    const { container } = render(
      <ViewerProvider pages={pages} initialIndex={1}>
        <ControlsToggle />
        <Toolbar />
      </ViewerProvider>
    );

    toggleControls();

    const slider = screen.getByRole("slider", { name: "Reading progress" });

    expect(getToolbar(container)).toContainElement(slider);
    expect(slider).toHaveAttribute("min", "0");
    expect(slider).toHaveAttribute("max", "2");
    expect(slider).toHaveValue("1");
    expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();
  });

  it("keeps consumer-supplied children instead of the default progress", () => {
    render(
      <ViewerProvider pages={pages}>
        <ControlsToggle />
        <Toolbar>
          <span data-testid="custom">controls</span>
        </Toolbar>
      </ViewerProvider>
    );
    toggleControls();

    expect(screen.getByTestId("custom")).toBeInTheDocument();
    expect(screen.queryByRole("slider")).toBeNull();
  });

  it("keeps its controls visible for the length of a slider drag", () => {
    vi.useFakeTimers();

    try {
      const { container } = render(
        <ViewerProvider pages={pages}>
          <ControlsToggle />
          <Toolbar />
        </ViewerProvider>
      );

      const toolbar = getToolbar(container);

      toggleControls();
      fireEvent.pointerOver(toolbar);
      fireEvent.pointerDown(screen.getByRole("slider"));
      // A finger that drags past the edge of the toolbar leaves it, which is
      // what used to let the controls hide and turn inert mid-drag.
      fireEvent.pointerOut(toolbar);

      act(() => vi.advanceTimersByTime(10_000));

      expect(toolbar).toHaveAttribute("aria-hidden", "false");

      fireEvent.pointerUp(window);

      act(() => vi.advanceTimersByTime(2000));

      expect(toolbar).toHaveAttribute("aria-hidden", "true");
    } finally {
      vi.useRealTimers();
    }
  });

  it("reveals and hides its controls together with PageNavigation", () => {
    vi.useFakeTimers();

    try {
      const { container } = render(
        <ViewerProvider pages={pages}>
          <ControlsToggle />
          <Toolbar />
          <PageNavigation />
        </ViewerProvider>
      );

      const controls = [
        getToolbar(container),
        getByClassName(container, "pcv-page-navigation"),
      ];

      const expectHidden = (hidden: boolean): void => {
        for (const control of controls) {
          expect(control).toHaveAttribute("aria-hidden", String(hidden));
        }
      };

      expectHidden(true);

      toggleControls();
      expectHidden(false);

      act(() => vi.advanceTimersByTime(2000));
      expectHidden(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it("hides its controls immediately when they are toggled again", () => {
    vi.useFakeTimers();

    try {
      const { container } = render(
        <ViewerProvider pages={pages}>
          <ControlsToggle />
          <Toolbar />
        </ViewerProvider>
      );

      const toolbar = getToolbar(container);

      toggleControls();

      expect(toolbar).toHaveAttribute("aria-hidden", "false");

      toggleControls();

      expect(toolbar).toHaveAttribute("aria-hidden", "true");

      act(() => vi.advanceTimersByTime(2000));

      expect(toolbar).toHaveAttribute("aria-hidden", "true");
    } finally {
      vi.useRealTimers();
    }
  });

  it("lays its controls out along the reading direction", () => {
    const { container } = render(
      <ViewerProvider pages={pages} initialReadingDirection="rtl">
        <Toolbar />
      </ViewerProvider>
    );

    const toolbar = getToolbar(container);

    expect(toolbar).toHaveAttribute("dir", "rtl");
    expect(toolbar).toHaveAttribute("data-reading-direction", "rtl");
  });

  it("keeps its controls visible while a pointer rests on them", () => {
    vi.useFakeTimers();

    try {
      const { container } = render(
        <ViewerProvider pages={pages}>
          <ControlsToggle />
          <Toolbar />
        </ViewerProvider>
      );

      const toolbar = getToolbar(container);

      toggleControls();
      fireEvent.pointerOver(toolbar);

      act(() => vi.advanceTimersByTime(10_000));

      expect(toolbar).toHaveAttribute("aria-hidden", "false");
    } finally {
      vi.useRealTimers();
    }
  });

  it("restarts the countdown when the pointer leaves its controls", () => {
    vi.useFakeTimers();

    try {
      const { container } = render(
        <ViewerProvider pages={pages}>
          <ControlsToggle />
          <Toolbar />
        </ViewerProvider>
      );

      const toolbar = getToolbar(container);

      toggleControls();
      fireEvent.pointerOver(toolbar);
      act(() => vi.advanceTimersByTime(10_000));

      fireEvent.pointerOut(toolbar);
      act(() => vi.advanceTimersByTime(1500));

      expect(toolbar).toHaveAttribute("aria-hidden", "false");

      act(() => vi.advanceTimersByTime(500));

      expect(toolbar).toHaveAttribute("aria-hidden", "true");
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps its controls visible while they hold focus", () => {
    vi.useFakeTimers();

    try {
      const { container } = render(
        <ViewerProvider pages={pages}>
          <ControlsToggle />
          <Toolbar>
            <button type="button">Zoom</button>
          </Toolbar>
        </ViewerProvider>
      );

      const toolbar = getToolbar(container);

      toggleControls();
      fireEvent.focusIn(screen.getByRole("button", { name: "Zoom" }));

      act(() => vi.advanceTimersByTime(10_000));

      expect(toolbar).toHaveAttribute("aria-hidden", "false");
    } finally {
      vi.useRealTimers();
    }
  });

  it("applies a consumer class name alongside the base class", () => {
    const { container } = render(
      <ViewerProvider pages={pages}>
        <Toolbar className="reader-toolbar" />
      </ViewerProvider>
    );

    expect(getToolbar(container)).toHaveClass("pcv-toolbar", "reader-toolbar");
  });
});
