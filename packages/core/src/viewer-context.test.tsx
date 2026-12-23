import { act, render, renderHook, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { definePlugin } from "./plugin";
import { ViewerProvider, useViewerContext } from "./viewer-context";
import type {
  ViewerContextValue,
  ViewerPage,
  ViewerProviderProps,
} from "./viewer-context";
import { getPreviousSpreadIndex, getScrubSpread } from "./viewer-spreads";

const pages: ViewerPage[] = [
  { id: "p1", src: "page1.png", title: "Page 1" },
  { id: "p2", src: "page2.png", title: "Page 2" },
  { id: "p3", src: "page3.png", title: "Page 3" },
  { id: "p4", src: "page4.png", title: "Page 4" },
  { id: "p5", src: "page5.png", title: "Page 5" },
];

// The third page is a whole two-page spread delivered as one landscape image.
const spreadPages: ViewerPage[] = pages.map((page, index) =>
  index === 2 ? { ...page, layout: "spread" } : page
);

const makeWrapper = (props?: Partial<ViewerProviderProps>) =>
  function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <ViewerProvider pages={pages} {...props}>
        {children}
      </ViewerProvider>
    );
  };

// Each controllable setting is set to the first or the second of two values.
const viewModeValues = ["single", "double"] as const;
const pageFitModeValues = ["height", "width"] as const;
const readingDirectionValues = ["rtl", "ltr"] as const;

/** Steps forward and reports where the reading position landed. */
const NextPageTrigger = () => {
  const { currentIndex, goToNext } = useViewerContext();

  return (
    <button onClick={goToNext} type="button">
      {currentIndex}
    </button>
  );
};

/** A double-page reader over a page list that a rerender can replace. */
const renderWithPages = (currentPages: (ViewerPage | undefined)[]) => (
  <ViewerProvider initialViewMode="double" pages={currentPages}>
    <NextPageTrigger />
  </ViewerProvider>
);

const CurrentIndexOutput = () => {
  const { currentIndex } = useViewerContext();

  return <output data-testid="current-index">{currentIndex}</output>;
};

/** A double-page reader opened on the fourth page, over a replaceable list. */
const renderFacingPage = (currentPages: (ViewerPage | undefined)[]) => (
  <ViewerProvider
    initialIndex={3}
    initialViewMode="double"
    pages={currentPages}
  >
    <CurrentIndexOutput />
  </ViewerProvider>
);

describe("ViewerProvider / useViewerContext", () => {
  it("initializes with correct default state", () => {
    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper(),
    });

    expect(result.current.currentIndex).toBe(0);
    expect(result.current.viewMode).toBe("single");
    expect(result.current.readingDirection).toBe("rtl");
    expect(result.current.pages).toBe(pages);
    expect(result.current.plugins).toStrictEqual([]);
  });

  it("preloads no image beyond the viewport by default", () => {
    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper(),
    });

    expect(result.current.imagePreloadSpreads).toBe(0);
  });

  it("holds the image preload window as whole spreads", () => {
    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper({ imagePreloadSpreads: 2.7 }),
    });

    expect(result.current.imagePreloadSpreads).toBe(2);
  });

  it("preloads nothing for a negative window", () => {
    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper({ imagePreloadSpreads: -3 }),
    });

    expect(result.current.imagePreloadSpreads).toBe(0);
  });

  it("registers plugins in the viewer context", () => {
    const plugin = definePlugin({ name: "analytics" });

    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper({ plugins: [plugin] }),
    });

    expect(result.current.plugins).toStrictEqual([plugin]);
  });

  it("initializes and changes the page fit mode", () => {
    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper({ initialPageFitMode: "actual" }),
    });

    expect(result.current.pageFitMode).toBe("actual");

    act(() => {
      result.current.setPageFitMode("width");
    });

    expect(result.current.pageFitMode).toBe("width");
  });

  it("rests the zoom scale at 1 and keeps it there through resetZoom", () => {
    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper(),
    });

    expect(result.current.zoomScale).toBe(1);

    act(() => {
      result.current.resetZoom();
    });

    expect(result.current.zoomScale).toBe(1);
  });

  it("reports the zoom limits and leaves the scale alone without a viewport", () => {
    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper(),
    });

    expect(result.current.minZoomScale).toBe(0.5);
    expect(result.current.maxZoomScale).toBe(4);

    act(() => {
      result.current.setZoomScale(2);
    });

    expect(result.current.zoomScale).toBe(1);
  });

  it("clamps initialIndex to the valid range", () => {
    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper({ initialIndex: 100 }),
    });

    expect(result.current.currentIndex).toBe(4);
  });

  it("clamps a negative initialIndex to 0", () => {
    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper({ initialIndex: -1 }),
    });

    expect(result.current.currentIndex).toBe(0);
  });

  it.each([
    ["a fractional value", 1.5, 1],
    ["NaN", Number.NaN, 0],
    ["positive infinity", Number.POSITIVE_INFINITY, 0],
    ["negative infinity", Number.NEGATIVE_INFINITY, 0],
  ])(
    "normalizes %s passed as initialIndex",
    (_description, initialIndex, expectedIndex) => {
      const { result } = renderHook(() => useViewerContext(), {
        wrapper: makeWrapper({ initialIndex }),
      });

      expect(result.current.currentIndex).toBe(expectedIndex);
    }
  );

  it("clamps the current index when the pages list shrinks", () => {
    const { rerender } = render(
      <ViewerProvider pages={pages} initialIndex={3}>
        <CurrentIndexOutput />
      </ViewerProvider>
    );

    expect(screen.getByTestId("current-index")).toHaveTextContent("3");

    rerender(
      <ViewerProvider pages={pages.slice(0, 1)} initialIndex={3}>
        <CurrentIndexOutput />
      </ViewerProvider>
    );

    expect(screen.getByTestId("current-index")).toHaveTextContent("0");
  });

  it("goToNext advances to the next page", () => {
    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper(),
    });

    act(() => {
      result.current.goToNext();
    });

    expect(result.current.currentIndex).toBe(1);
  });

  it("goToPrev goes back to the previous page", () => {
    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper({ initialIndex: 2 }),
    });

    act(() => {
      result.current.goToPrev();
    });

    expect(result.current.currentIndex).toBe(1);
  });

  it("goToNext does not advance past the last page", () => {
    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper({ initialIndex: 4 }),
    });

    act(() => {
      result.current.goToNext();
    });

    expect(result.current.currentIndex).toBe(4);
  });

  it("does not split the final double-page spread", () => {
    const { result } = renderHook(() => useViewerContext(), {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <ViewerProvider
          initialIndex={1}
          initialViewMode="double"
          pages={pages.slice(0, 3)}
          spreadStartIndex={1}
        >
          {children}
        </ViewerProvider>
      ),
    });

    act(() => {
      result.current.goToNext();
    });

    expect(result.current.currentIndex).toBe(1);
  });

  it("goToPrev does not go before the first page", () => {
    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper({ initialIndex: 0 }),
    });

    act(() => {
      result.current.goToPrev();
    });

    expect(result.current.currentIndex).toBe(0);
  });

  it("goTo navigates to an arbitrary page", () => {
    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper(),
    });

    act(() => {
      result.current.goTo(3);
    });

    expect(result.current.currentIndex).toBe(3);
  });

  it("supports controlled navigation and reports only index changes", () => {
    const onIndexChange = vi.fn<(index: number) => void>();

    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper({ currentIndex: 2, onIndexChange }),
    });

    expect(result.current.currentIndex).toBe(2);

    act(() => {
      result.current.goToNext();
    });

    expect(result.current.currentIndex).toBe(2);
    expect(onIndexChange).toHaveBeenCalledExactlyOnceWith(3);

    act(() => {
      result.current.goTo(2);
    });

    expect(onIndexChange).toHaveBeenCalledOnce();
  });

  it("updates the controlled index from the latest prop", () => {
    const { rerender } = render(
      <ViewerProvider pages={pages} currentIndex={1}>
        <CurrentIndexOutput />
      </ViewerProvider>
    );

    expect(screen.getByTestId("current-index")).toHaveTextContent("1");

    rerender(
      <ViewerProvider pages={pages} currentIndex={4}>
        <CurrentIndexOutput />
      </ViewerProvider>
    );

    expect(screen.getByTestId("current-index")).toHaveTextContent("4");
  });

  it("reports uncontrolled programmatic navigation without duplicate callbacks", () => {
    const onIndexChange = vi.fn<(index: number) => void>();

    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper({ onIndexChange }),
    });

    act(() => {
      result.current.goTo(3);
    });

    expect(result.current.currentIndex).toBe(3);
    expect(onIndexChange).toHaveBeenCalledExactlyOnceWith(3);

    act(() => {
      result.current.goTo(3);
    });

    expect(onIndexChange).toHaveBeenCalledOnce();
  });

  it.each([
    ["a fractional value", 2.9, 2],
    ["NaN", Number.NaN, 0],
    ["positive infinity", Number.POSITIVE_INFINITY, 0],
    ["negative infinity", Number.NEGATIVE_INFINITY, 0],
  ])("normalizes %s passed to goTo", (_description, index, expectedIndex) => {
    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper(),
    });

    act(() => {
      result.current.goTo(index);
    });

    expect(result.current.currentIndex).toBe(expectedIndex);
  });

  it("navigates pre-spread pages individually in double mode", () => {
    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper({ initialViewMode: "double", spreadStartIndex: 1 }),
    });

    expect(result.current.spreadStartIndex).toBe(1);

    act(() => {
      result.current.goToNext();
    });

    expect(result.current.currentIndex).toBe(1);

    act(() => {
      result.current.goToNext();
    });

    expect(result.current.currentIndex).toBe(3);

    act(() => {
      result.current.goToPrev();
    });

    expect(result.current.currentIndex).toBe(1);
  });

  it("goToNext advances by 2 pages in double mode", () => {
    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper({ initialViewMode: "double" }),
    });

    act(() => {
      result.current.goToNext();
    });

    expect(result.current.currentIndex).toBe(2);
  });

  it("goToPrev goes back 2 pages in double mode", () => {
    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper({ initialIndex: 4, initialViewMode: "double" }),
    });

    act(() => {
      result.current.goToPrev();
    });

    expect(result.current.currentIndex).toBe(2);
  });

  it("turns through a spread page as one step in double mode", () => {
    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper({ initialViewMode: "double", pages: spreadPages }),
    });

    // The pages before the spread still pair with each other.
    act(() => {
      result.current.goToNext();
    });

    expect(result.current.currentIndex).toBe(2);

    // The spread fills a page set on its own, so one step leaves it whole.
    act(() => {
      result.current.goToNext();
    });

    expect(result.current.currentIndex).toBe(3);

    act(() => {
      result.current.goToPrev();
    });

    expect(result.current.currentIndex).toBe(2);

    act(() => {
      result.current.goToPrev();
    });

    expect(result.current.currentIndex).toBe(0);
  });

  it("turns through a spread page as one step in single mode", () => {
    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper({ initialIndex: 2, pages: spreadPages }),
    });

    act(() => {
      result.current.goToNext();
    });

    expect(result.current.currentIndex).toBe(3);

    act(() => {
      result.current.goToPrev();
    });

    expect(result.current.currentIndex).toBe(2);
  });

  it("leaves the page before a spread unpaired", () => {
    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper({
        initialViewMode: "double",
        pages: spreadPages,
        spreadStartIndex: 1,
      }),
    });

    // Counted from page 2, the page facing the spread would be page 3, which
    // the spread takes for itself, so page 2 is turned through on its own.
    act(() => {
      result.current.goToNext();
    });

    expect(result.current.currentIndex).toBe(1);

    act(() => {
      result.current.goToNext();
    });

    expect(result.current.currentIndex).toBe(2);
  });

  it("regroups the pages once a lazily resolved page turns out to be a spread", () => {
    const unresolvedPages: (ViewerPage | undefined)[] = pages.map(
      (page, index) => (index === 2 ? undefined : page)
    );

    const { rerender } = render(renderWithPages(unresolvedPages));
    const goToNext = screen.getByRole("button");

    act(() => {
      goToNext.click();
    });

    expect(goToNext).toHaveTextContent("2");

    rerender(renderWithPages(spreadPages));

    act(() => {
      goToNext.click();
    });

    // The resolved page is a spread, so the step that would have paired it
    // with the page after it now leaves it whole.
    expect(goToNext).toHaveTextContent("3");
  });

  it.each([
    ["the first spread", 1, 0, pages, 0],
    ["a page that opens a spread", 2, 0, pages, 2],
    ["the cover before the spread start", 0, 1, pages, 0],
    ["a spread counted from the spread start", 2, 1, pages, 1],
    ["a page before a spread page", 1, 0, spreadPages, 0],
    ["a spread page", 2, 0, spreadPages, 2],
    ["a spread after a spread page", 4, 0, spreadPages, 3],
  ])(
    "shows %s when it switches to double-page mode",
    (_description, index, spreadStartIndex, pageList, expectedIndex) => {
      const onIndexChange = vi.fn<(index: number) => void>();

      const { result } = renderHook(() => useViewerContext(), {
        wrapper: makeWrapper({
          initialIndex: index,
          pages: pageList,
          onIndexChange,
          spreadStartIndex,
        }),
      });

      act(() => {
        result.current.setViewMode("double");
      });

      expect(result.current.currentIndex).toBe(expectedIndex);

      act(() => {
        result.current.setViewMode("single");
      });

      expect(result.current.currentIndex).toBe(index);
      expect(onIndexChange).not.toHaveBeenCalled();
    }
  );

  it("turns from the spread a facing page was shown in", () => {
    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper({ initialIndex: 1 }),
    });

    act(() => {
      result.current.setViewMode("double");
    });

    act(() => {
      result.current.goToNext();
    });

    expect(result.current.currentIndex).toBe(2);

    act(() => {
      result.current.setViewMode("single");
    });

    expect(result.current.currentIndex).toBe(2);
  });

  it("shows the spread of a controlled index in a controlled double-page mode", () => {
    const onIndexChange = vi.fn<(index: number) => void>();

    const renderControlled = (
      currentIndex: number,
      viewMode: "single" | "double"
    ) => (
      <ViewerProvider
        currentIndex={currentIndex}
        onIndexChange={onIndexChange}
        pages={pages}
        viewMode={viewMode}
      >
        <CurrentIndexOutput />
      </ViewerProvider>
    );

    const { rerender } = render(renderControlled(1, "single"));

    expect(screen.getByTestId("current-index")).toHaveTextContent("1");

    rerender(renderControlled(1, "double"));

    expect(screen.getByTestId("current-index")).toHaveTextContent("0");

    rerender(renderControlled(3, "double"));

    expect(screen.getByTestId("current-index")).toHaveTextContent("2");

    rerender(renderControlled(3, "single"));

    expect(screen.getByTestId("current-index")).toHaveTextContent("3");
    expect(onIndexChange).not.toHaveBeenCalled();
  });

  it("keeps the page being read on screen as the pages around it resolve", () => {
    const { rerender } = render(renderFacingPage(pages));

    expect(screen.getByTestId("current-index")).toHaveTextContent("2");

    // The page before it turns out to be a spread, which shares its set with
    // no other page.
    rerender(renderFacingPage(spreadPages));

    expect(screen.getByTestId("current-index")).toHaveTextContent("3");
  });

  it("keeps the spread on screen when a spread page far behind is forgotten", () => {
    const { rerender } = render(renderFacingPage(spreadPages));

    expect(screen.getByTestId("current-index")).toHaveTextContent("3");

    rerender(renderFacingPage(pages));

    expect(screen.getByTestId("current-index")).toHaveTextContent("3");
  });

  it("setViewMode changes the view mode", () => {
    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper(),
    });

    act(() => {
      result.current.setViewMode("double");
    });

    expect(result.current.viewMode).toBe("double");
  });

  it("setReadingDirection changes the reading direction", () => {
    const { result } = renderHook(() => useViewerContext(), {
      wrapper: makeWrapper(),
    });

    act(() => {
      result.current.setReadingDirection("ltr");
    });

    expect(result.current.readingDirection).toBe("ltr");
  });

  describe.each([
    {
      callbackName: "onViewModeChange",
      initialName: "initialViewMode",
      name: "viewMode",
      select: (context: ViewerContextValue, position: 0 | 1) => {
        context.setViewMode(viewModeValues[position]);
      },
      values: viewModeValues,
    },
    {
      callbackName: "onPageFitModeChange",
      initialName: "initialPageFitMode",
      name: "pageFitMode",
      select: (context: ViewerContextValue, position: 0 | 1) => {
        context.setPageFitMode(pageFitModeValues[position]);
      },
      values: pageFitModeValues,
    },
    {
      callbackName: "onReadingDirectionChange",
      initialName: "initialReadingDirection",
      name: "readingDirection",
      select: (context: ViewerContextValue, position: 0 | 1) => {
        context.setReadingDirection(readingDirectionValues[position]);
      },
      values: readingDirectionValues,
    },
  ] as const)(
    "controlled $name",
    ({ callbackName, initialName, name, select, values: [first, second] }) => {
      const SettingOutput = () => (
        <output data-testid="setting">{useViewerContext()[name]}</output>
      );

      it("mirrors the controlled value and reports only changes", () => {
        const onChange = vi.fn<(value: string) => void>();

        const { result } = renderHook(() => useViewerContext(), {
          wrapper: makeWrapper({ [callbackName]: onChange, [name]: first }),
        });

        expect(result.current[name]).toBe(first);

        act(() => {
          select(result.current, 1);
        });

        expect(result.current[name]).toBe(first);
        expect(onChange).toHaveBeenCalledExactlyOnceWith(second);

        act(() => {
          select(result.current, 0);
        });

        expect(onChange).toHaveBeenCalledOnce();
      });

      it("updates from the latest prop and ignores the initial value", () => {
        const { rerender } = render(
          <ViewerProvider
            pages={pages}
            {...{ [initialName]: second, [name]: first }}
          >
            <SettingOutput />
          </ViewerProvider>
        );

        expect(screen.getByTestId("setting")).toHaveTextContent(first);

        rerender(
          <ViewerProvider
            pages={pages}
            {...{ [initialName]: second, [name]: second }}
          >
            <SettingOutput />
          </ViewerProvider>
        );

        expect(screen.getByTestId("setting")).toHaveTextContent(second);
      });

      it("reports uncontrolled changes without duplicate callbacks", () => {
        const onChange = vi.fn<(value: string) => void>();

        const { result } = renderHook(() => useViewerContext(), {
          wrapper: makeWrapper({
            [callbackName]: onChange,
            [initialName]: first,
          }),
        });

        act(() => {
          select(result.current, 1);
        });

        expect(result.current[name]).toBe(second);
        expect(onChange).toHaveBeenCalledExactlyOnceWith(second);

        act(() => {
          select(result.current, 1);
        });

        expect(onChange).toHaveBeenCalledOnce();
      });
    }
  );

  it("throws when called outside of ViewerProvider", () => {
    expect(() => {
      renderHook(() => useViewerContext());
    }).toThrow("useViewerContext must be used within a ViewerProvider");
  });
});

describe(getPreviousSpreadIndex, () => {
  it("stops at the spread start from an index the spreads skip", () => {
    expect(getPreviousSpreadIndex(1, -1, 0, "double", pages)).toBe(0);
  });
});

describe(getScrubSpread, () => {
  const scrubbedPages = Array.from({ length: 6 }, (_, index) => ({
    id: `p${index + 1}`,
    src: `page${index + 1}.png`,
    title: `Page ${index + 1}`,
  }));

  it("places a position between the spread it has passed and the next", () => {
    // Spreads open at 0, 2, and 4, so 2.5 is a quarter of the way from the
    // second spread to the third.
    expect(getScrubSpread(2.5, 0, 5, 0, "double", scrubbedPages)).toStrictEqual(
      {
        fraction: 0.25,
        index: 2,
        nearestIndex: 2,
      }
    );
    expect(getScrubSpread(3, 0, 5, 0, "double", scrubbedPages)).toStrictEqual({
      fraction: 0.5,
      index: 2,
      nearestIndex: 4,
    });
  });

  it("rests on the last spread past which there is nothing to move towards", () => {
    expect(getScrubSpread(5, 0, 5, 0, "double", scrubbedPages)).toStrictEqual({
      fraction: 0,
      index: 4,
      nearestIndex: 4,
    });
    expect(getScrubSpread(9, 0, 5, 0, "single", scrubbedPages)).toStrictEqual({
      fraction: 0,
      index: 5,
      nearestIndex: 5,
    });
  });
});
