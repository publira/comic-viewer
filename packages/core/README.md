# `@publira/comic-viewer`

A composable React viewer for comics and manga. It provides a virtualized viewport, responsive single- and double-page modes, and plugin hooks for custom page-fetching and transformation pipelines.

## Demos

- [Standard demo](https://demo.comic-viewer.publira.dev/) — the viewer with the bundled `default.css` stylesheet.
- [Tailwind CSS demo](https://demo-tw.comic-viewer.publira.dev/) — the same viewer styled through utilities on the public primitives, without the stylesheet.

## Installation

```bash
npm install @publira/comic-viewer
# or
pnpm add @publira/comic-viewer
# or
yarn add @publira/comic-viewer
```

`react` 19 or later is required as a peer dependency.

## Versioning

From `1.0.0` on, `@publira/comic-viewer` follows [Semantic Versioning](https://semver.org/): a breaking change to the public API below waits for a major release, a backward-compatible addition comes in a minor release, and a patch release fixes bugs. The [changelog](https://github.com/publira/comic-viewer/blob/main/packages/core/CHANGELOG.md) lists every release and marks its breaking changes. Before `1.0.0`, a minor `0.x` release could break the API.

### Public API

The public API is what this README documents:

- The exports of `@publira/comic-viewer`: its components, hooks, and functions, their props, options, and return values, and the TypeScript types it exports.
- The package entry points, `@publira/comic-viewer` and `@publira/comic-viewer/default.css`, and the range of the `react` peer dependency.
- The `pcv-*` class names, the `data-*` attributes and their values, and the `--pcv-*` custom properties that the viewer sets or `default.css` reads, which the [Tailwind CSS](#tailwind-css) setup and stylesheets of your own select and set.
- The states the viewer reports through `aria-hidden`, `inert`, `aria-pressed`, and `aria-busy` where this README names them.

Some things may change in a minor or patch release:

- The DOM structure between the documented elements, and any class name, attribute, or custom property this README does not name. Select an element by its class and data attributes rather than by its tag or its place in the tree.
- The roles and the default accessible names of the elements, which follow accessibility fixes. Name the controls through `aria-label` or their children when the wording matters.
- The look of `default.css`, such as its spacing, colors, and transitions, as long as the selectors and custom properties above keep working. Style the viewer yourself when you need a look that never moves.
- Anything that is not reached through an entry point above, such as a file under `dist`.

### Page types

The page model is settled for `1.0.0`. `PageMetadata` holds what every page has (`id`, `title`, `width`, `height`, and `layout`), `ImagePage` adds the image fields the built-in loader reads (`src`, which it requires, and `srcset`, `mimeType`, and `placeholder`), and `ViewerPage` is the same type as `ImagePage`. `ComicViewer.Root`, `resolvePage`, and `useViewerContext` accept any `PageMetadata`, and `Viewport` requires `ImagePage` unless it draws the pages itself through `renderPage`.

## CSS setup

Import the package stylesheet once in the client entry point or in the component that renders the viewer when you want the default layout and appearance:

```tsx
import "@publira/comic-viewer/default.css";
```

`default.css` is optional. Omit it when you override the viewer styles through `className`, such as with Tailwind CSS, or when you provide all styles independently. In either case, give the viewer's parent an explicit size so the viewport can fill the available area. Compose the public `ViewportTrack`, `ViewportPageSet`, and `ViewportPageSlot` components to style the page-turn structure without targeting implementation classes.

## Basic usage

Import the package namespace and compose `ComicViewer.Root` with `ComicViewer.Viewport`, providing a page list. Each component is an independent named export, so a bundler can omit the ones you never render. A page needs an `id`, `src`, and accessible `title`; `width`, `height`, `layout`, `mimeType`, `placeholder`, and [`srcset`](#responsive-page-images) are optional. A page the application draws itself needs no `src`, as [pages without an image](#pages-without-an-image) describes.

```tsx
import * as ComicViewer from "@publira/comic-viewer";
import type { ViewerPage } from "@publira/comic-viewer";

import "@publira/comic-viewer/default.css";

const pages: ViewerPage[] = [
  {
    id: "page-1",
    src: "https://example.com/pages/1.jpg",
    title: "Page 1",
    width: 1200,
    height: 1800,
  },
  {
    id: "page-2",
    src: "https://example.com/pages/2.jpg",
    title: "Page 2",
    width: 1200,
    height: 1800,
  },
];

export function Reader() {
  return (
    <div style={{ height: "100vh" }}>
      <ComicViewer.Root pages={pages} initialReadingDirection="rtl">
        <ComicViewer.Viewport />
        <ComicViewer.Toolbar />
        <ComicViewer.PageNavigation />
      </ComicViewer.Root>
    </div>
  );
}
```

`initialReadingDirection` defaults to `"rtl"` for right-to-left manga reading. Set it to `"ltr"` for left-to-right comics. The viewport switches between single and double-page display based on its width; use `doublePageThreshold` to change the default 768px breakpoint.

### The viewport element

`Viewport` renders one `div` carrying the `pcv-viewport` class and your `className`. It is a `region` named `Comic pages` by default, and it takes the focus, so a keyboard turns the pages with the arrow keys and reveals the controls with <kbd>Enter</kbd> or <kbd>Space</kbd> from there. It is not a button: the pages it holds, [a start or an end page](#start-and-end-pages) among them, may carry links and buttons of their own, and a region leaves them their roles. Pass `aria-label` to name it in the reader's language, the way the navigation controls are named.

```tsx
<ComicViewer.Viewport aria-label="漫画のページ" />
```

The element reports its state through data attributes, which `default.css` and the [Tailwind CSS](#tailwind-css) setup read and a stylesheet of your own can read too: `data-reading-direction` and `data-view-mode` for the reader's direction and whether it shows one page or two, `data-page-fit-mode` for the page size, `data-page-count` for the number of pages on screen, `data-slide-direction` and `data-transition-state` for the page turn in progress, `data-dragging` while a swipe follows the finger, and `data-pannable` and `data-panning` while a page larger than the viewport can be moved and while it is being moved. The role and the name are not part of the styling contract; select the element by its class rather than by `[role]`.

### Viewport gestures

The viewport turns the page from a click near its left or right edge, a horizontal swipe, and the arrow keys, and a double tap returns a page to fit-to-width. Every one of them is enabled by default. Pass `gestures` to turn one off or tune it; each gesture has a group of its own, so a setting added later joins its group rather than becoming another prop.

```tsx
<ComicViewer.Viewport
  gestures={{
    doubleTap: { enabled: false },
    edgeClick: { ratio: 0.2 },
    keyboard: { scope: "global" },
    swipe: { enabled: true },
  }}
/>
```

- `edgeClick.ratio` is the share of the viewport width each edge takes, from `0` to `0.5`, and defaults to `0.3`. With `edgeClick.enabled` set to `false`, a click anywhere on the page toggles the [reader controls](#reader-control-visibility) instead.
- The arrow keys answer only while the viewport is focused, so two viewers on one page never turn together and a key pressed elsewhere on the page keeps its usual meaning. A click or a tap on the viewport focuses it. `keyboard.scope: "global"` listens on the whole window instead, for a page that holds a single reader. Either way, a key pressed in a form field, a link, or a button inside a page is left to it.
- <kbd>Tab</kbd> moves from the viewport to the controls of the pages on screen alone. The spreads the rail holds on either side stay mounted but `inert`, and when a turn moves a focused control off screen, the viewport takes the focus.
- `keyboard.enabled: false` stops the arrow keys only. <kbd>Enter</kbd> and <kbd>Space</kbd> keep toggling the reader controls, so a keyboard can still reach them.
- `swipe.enabled: false` neither drags the page rail nor turns the page from a swipe, while pinching and panning a zoomed page keep working.

### Per-viewer theme

When using `default.css`, each viewer root falls back to `#111111` for `--pcv-bg` and `#f3f3f3` for `--pcv-fg`. Add a class to `ComicViewer.Root` and set those properties on that same element to theme viewers independently:

```tsx
<ComicViewer.Root pages={pages} className="night-reader">
  <ComicViewer.Viewport />
</ComicViewer.Root>
```

```css
.pcv-root.night-reader {
  --pcv-bg: #0f172a;
  --pcv-fg: #e2e8f0;
}
```

### Page size and panning

Pages initially fit their height. Pinch with two fingers to zoom and move the page; once zoomed, drag with one pointer to pan. Panning stops where the edge of the page meets the edge of the viewport, and an axis on which the page fits stays centered. A single-finger double tap resets the page to fit-to-width. These gestures take priority over page navigation, so they cannot accidentally turn the page.

A page fitted to the width can be taller than the viewport. A vertical drag or the mouse wheel then moves it between its top and bottom edges, while a horizontal swipe and a click near the left or right edge still turn the page. Once the wheel reaches the edge of the page, it scrolls the document again.

The viewer ships no zoom UI of its own, but it reports the scale and lets you change it, so that you can build one for readers without a touch screen. `useViewerContext()` carries `zoomScale`, which is `1` while the spread rests at the size its fit mode gives it, and three things to build on:

- `setZoomScale(scale, focalPoint?)` zooms the current spread to `scale`. The point at `focalPoint`, given in client coordinates such as a wheel event's `clientX` and `clientY`, stays where it is on screen, and the centre of the viewport does without one. The pan offset stays within the bounds a pinch keeps it in. A call made while a scrub of `PageProgressSlider` is in progress is ignored.
- `minZoomScale` and `maxZoomScale` are the limits a pinch and `setZoomScale` hold the scale within, so a control can disable itself at either end.
- `resetZoom()` returns the spread to its resting position by clearing both the scale and the pan offset.

The scale belongs to the spread rather than to the reader, so turning the page or changing the fit mode returns it to `1` on its own.

```tsx
import * as ComicViewer from "@publira/comic-viewer";

const ZoomControls = () => {
  const { maxZoomScale, minZoomScale, resetZoom, setZoomScale, zoomScale } =
    ComicViewer.useViewerContext();

  return (
    <div>
      <button
        disabled={zoomScale <= minZoomScale}
        onClick={() => setZoomScale(zoomScale - 0.5)}
        type="button"
      >
        Zoom out
      </button>
      <button disabled={zoomScale === 1} onClick={resetZoom} type="button">
        {Math.round(zoomScale * 100)}%
      </button>
      <button
        disabled={zoomScale >= maxZoomScale}
        onClick={() => setZoomScale(zoomScale + 0.5)}
        type="button"
      >
        Zoom in
      </button>
    </div>
  );
};
```

### Controlled navigation

By default, the viewer manages its page index internally. Set `initialIndex` to choose its starting page. To synchronize the index with a router, persisted state, or another control, pass `currentIndex` and update it from `onIndexChange`. Both values are zero-based. The callback is called only when navigation changes the index, including navigation through buttons, keyboard input, viewport edge clicks, swipes, and `useViewerContext().goTo()`.

```tsx
import { useState } from "react";

const [currentIndex, setCurrentIndex] = useState(0);

<ComicViewer.Root
  currentIndex={currentIndex}
  onIndexChange={setCurrentIndex}
  pages={pages}
>
  <ComicViewer.Viewport />
</ComicViewer.Root>;
```

The reader settings follow the same pattern. `readingDirection`, `viewMode`, and `pageFitMode` each take a controlled value and a change callback, in place of `initialReadingDirection`, `initialViewMode`, and `initialPageFitMode`. The callbacks are called when a setting changes through `ReadingDirectionToggle`, `ViewModeToggle`, `PageFitModeToggle`, a double tap that resets the page to fit-to-width, or the setters on `useViewerContext()`. Hold them in the application to remember a reader's preferred direction across documents, or to drive the settings from a panel outside the viewer.

```tsx
const [readingDirection, setReadingDirection] =
  useState<ReadingDirection>("rtl");
const [viewMode, setViewMode] = useState<ViewMode>("double");
const [pageFitMode, setPageFitMode] = useState<PageFitMode>("height");

<ComicViewer.Root
  onPageFitModeChange={setPageFitMode}
  onReadingDirectionChange={setReadingDirection}
  onViewModeChange={setViewMode}
  pageFitMode={pageFitMode}
  pages={pages}
  readingDirection={readingDirection}
  viewMode={viewMode}
>
  <ComicViewer.Viewport />
  <ComicViewer.Toolbar />
</ComicViewer.Root>;
```

An uncontrolled view mode follows the viewport width as it crosses `doublePageThreshold`, but a controlled one belongs to the application and is not rewritten for it. A controlled `viewMode="double"` is shown as single pages while the viewport is too narrow for a spread, and `isDoublePageAvailable` reports that. Navigation steps one page at a time until a spread fits again. `onViewModeChange` is not called for that fallback, so a stored preference for spreads survives a narrow window.

A reader that goes from single pages to spreads shows the spread the current page belongs to, so page 2 opens as pages 1–2. The same holds for an index given through `currentIndex`, `initialIndex`, or `goTo()` that falls on the facing page of a spread. `useViewerContext().currentIndex` is then the page that opens the spread, while the viewer keeps the page it was given: `onIndexChange` is not called for the adjustment, and returning to single pages shows page 2 again unless the reader has turned the page in between.

### Double-page grouping

Use `spreadStartIndex` to leave leading pages unpaired before double-page spreads. The value is a zero-based page index: every page before it is shown individually in double-page mode, and that page begins pairing with the following page. For example, `spreadStartIndex={1}` renders page 1 as a cover and then pairs pages 2–3, 4–5, and so on. `spreadStartIndex={2}` renders pages 1 and 2 individually before pairing pages 3–4. This grouping and the navigation controls work the same way for both RTL and LTR readers. The default is `0`, which preserves the existing behavior of pairing from the first page. A page shown individually still takes the side its position in the spread gives it, so a cover sits opposite the page that follows it rather than on the same side.

```tsx
<ComicViewer.Root pages={pages} spreadStartIndex={1}>
  <ComicViewer.Viewport />
</ComicViewer.Root>
```

### Pages that are a whole spread

Magazines and collected volumes often deliver a two-page spread as one landscape image. Set `layout: "spread"` on such a page, the way EPUB fixed layout marks one with `rendition:page-spread-center`, and the viewer treats it as the pair of pages it is instead of squeezing it into one half. Every other page is `layout: "single"`, which is the default.

```tsx
const pages: ViewerPage[] = [
  { id: "page-1", src: "/pages/1.jpg", title: "Page 1" },
  { id: "page-2", src: "/pages/2.jpg", title: "Page 2" },
  {
    height: 1000,
    id: "page-3",
    layout: "spread",
    src: "/pages/3.png",
    title: "Page 3",
    width: 1600,
  },
];
```

In double-page mode the spread takes a page set of its own, reported as `data-page-count="1"` with no `data-page-side`, and fills the whole width of that set. It counts as both halves of the sheet it sits on, so a spread that would otherwise land in the middle of a sheet moves on to the next one: the page before it is shown on its own, facing the blank half, and every page after it keeps the side it would have had in print. In single-page mode the spread is shown whole, fitted to the width of the viewport, so a phone reader sees the whole picture rather than half of one.

Navigation steps over the spread as one unit in both modes, and it is one entry in `pages`, so `PageStatus` reports it as one page number and the reading progress counts it once. A page resolved later by `resolvePage` can turn out to be a spread; the grouping is recalculated as soon as its metadata arrives.

Both the page slot and the page carry `data-page-layout="spread"`, which is what `default.css` and the [Tailwind CSS](#tailwind-css) setup size it from. The attribute is absent for an ordinary page.

## React Server Components

The package starts with a `"use client"` directive, so every export a server component imports is a client reference. A server component can render the viewer itself as long as everything it passes can be serialized:

```tsx
// app/chapter/page.tsx, a server component
import * as ComicViewer from "@publira/comic-viewer";

export default async function ChapterPage() {
  const pages = await loadPages();

  return (
    <ComicViewer.Root pages={pages}>
      <ComicViewer.Viewport />
      <ComicViewer.Toolbar />
      <ComicViewer.PageNavigation />
    </ComicViewer.Root>
  );
}
```

A client component of your own that reads the viewer context, such as a custom toolbar button, can still be written among those children. Render the viewer from a client component instead when it needs any of the following:

- Function props such as `resolvePage`, `onIndexChange`, `plugins`, `renderPendingPage`, or `format`, because a function cannot be passed from the server to the client.
- The hooks, `definePlugin`, or `START_PAGE_INDEX`, which are client references on the server rather than the functions and value they hold.
- [`StartPage` and `EndPage`](#start-and-end-pages), or a `ViewportTrack` template from the [Tailwind CSS](#tailwind-css) setup. The viewer recognizes them by component, and a server component passes them as client references instead, so a slot page throws an error that asks for a client component, and a track is not taken as a template.

## Start and end pages

`StartPage` and `EndPage` hold content of your own at the two ends of the reading sequence: a notice before the chapter, a cover card, a link to the chapter that follows. Write them among the children of the viewer root, wherever they read best; the root takes them out of the tree and hands them to the viewport.

```tsx
<ComicViewer.Root pages={pages}>
  <ComicViewer.StartPage>
    <CoverNotice />
  </ComicViewer.StartPage>

  <ComicViewer.Viewport />

  <ComicViewer.EndPage>
    <NextChapterCard />
  </ComicViewer.EndPage>

  <ComicViewer.Toolbar />
  <ComicViewer.PageNavigation />
</ComicViewer.Root>
```

Each end takes as many of them as it is written with, and each one is a page of its own, turned to in the order it is written. Front and back matter that runs over several pages therefore stays out of the page count without being squeezed into a single card.

```tsx
<ComicViewer.Root pages={pages}>
  <ComicViewer.StartPage>
    <CoverNotice />
  </ComicViewer.StartPage>

  <ComicViewer.StartPage>
    <ChapterTitleCard />
  </ComicViewer.StartPage>

  <ComicViewer.Viewport />

  <ComicViewer.EndPage>
    <Afterword />
  </ComicViewer.EndPage>

  <ComicViewer.EndPage>
    <NextChapterCard />
  </ComicViewer.EndPage>
</ComicViewer.Root>
```

A viewer composed from `ViewerProvider` finds them among its own children in the same way, and so does a reader component of your own that passes its children on to the viewer root.

```tsx
<ComicViewer.ViewerProvider pages={pages}>
  <ComicViewer.StartPage>
    <CoverNotice />
  </ComicViewer.StartPage>

  <ComicViewer.Viewport />
</ComicViewer.ViewerProvider>
```

### Reading order and page numbering

The reader turns to an extra page exactly as it turns to a page of the document, through the navigation buttons, the keyboard, an edge click, or a swipe. None of them is counted in `pageCount` or in the zero-based index mapping of `pages`, so the numbering a reader sees stays the numbering of the document. They take the indexes next to the list instead: `N` start pages take `-N` to `-1`, and `M` end pages take `pageCount` to `pageCount + M - 1`, each of them in the order it is written, so the reading order stays monotonic. `minIndex` and `maxIndex` on `useViewerContext` report the two ends of that range. A viewer holding start pages opens on `minIndex`, the first of them; pass `initialIndex={0}` to open on the first page of the document instead. A controlled `currentIndex` reaches them through those same indexes, and `onIndexChange` reports them.

`START_PAGE_INDEX` stays `-1`, which is now the index of the start page nearest the document — the last one written — rather than the index every viewer with front matter opens on. Read `minIndex` for that.

`PageStatus` names the extra pages on screen rather than giving them a number: `Start page` or `End page` while the slot holds one page, `Start page 2 of 3` while it holds several, and `Start pages 1-2 of 3` for a spread that pairs two of them. It reads `Page 7 of 7` while an extra page shares a spread with a page of the document. Its `format` function receives the `slot` the viewer is showing, as `"start"`, `"end"`, or `undefined`, together with `firstSlotPage`, `lastSlotPage`, and `slotPageCount` for the places those pages take in the slot, so a reader can label them in its own words:

```tsx
<ComicViewer.PageStatus
  format={({ firstPage, lastPage, pageCount, slot, firstSlotPage }) => {
    if (slot === "start") {
      return firstSlotPage === 1 ? "Notice" : "Chapter title";
    }

    return slot === "end"
      ? "Next chapter"
      : `${firstPage}-${lastPage} / ${pageCount}`;
  }}
/>
```

### Spreads and styling

In double-page mode an extra page takes a half of the spread like any other page, following the same parity as the pages around it. With the default `spreadStartIndex={0}` every start page comes before the first spread and is shown on its own, so several of them are turned through one at a time, and the end pages pair by the parity of the pages before them: the first of them faces the last page whenever the document holds an odd number of pages, and the rest pair with each other. Pass a negative `spreadStartIndex` to count the spreads from a start page instead — `-1` pairs the last start page with the first page of the document, and `-2` pairs two start pages with each other.

Each of them renders one element carrying `pcv-page` and `pcv-page-slot`, with `data-page-slot="start"` or `data-page-slot="end"`, the `data-page-side` a page in its position would take, and `data-slot-page` and `data-slot-page-count` for the one-based place it takes among the pages of its slot. They take a `className` and the rest of the props of a `div`, and a custom `ViewportPageSlot` layout receives the same attributes so a stylesheet can tell an extra page from a page of the document, and one extra page from another.

```tsx
<ComicViewer.EndPage className="chapter-end">
  <NextChapterCard />
</ComicViewer.EndPage>
```

Links, buttons, form controls, and other interactive elements inside them keep their own clicks and touches: the viewport leaves a gesture that starts on a control alone instead of reading it as an edge click or a swipe.

What they hold keeps its state for as long as the page stays in the page rail, which holds the spread on screen and the spread on each side of it. A dialog opened from an extra page stays open, and a draft typed into one stays, through a switch between single-page and double-page mode and through a turn away from the page and back. The one exception is a spread that pairs two extra pages, because only one of the two can keep its state when the rail regroups them. When the spread splits, as it does when the viewer goes to single pages, the page that stays on screen keeps its state. When two extra pages come together into the spread, as they do when the viewer goes to double pages, the page that was on screen keeps its state. The other page is mounted anew in either case. An extra page the reader turns more than one spread away from leaves the rail, and is mounted anew when the reader comes back to it.

## Responsive page images

A page can offer its image in several renditions through `srcset`, and the viewer fetches the one nearest the size it is about to draw the page at, so a reader on a phone does not download the image a 4K display needs. The value takes the [`srcset` microsyntax of `<img>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/img#srcset), with `w` or `x` descriptors, and is parsed the way a browser parses it. A string already generated for an `<img>` element can be passed as it is.

```tsx
const pages: ViewerPage[] = [
  {
    height: 1800,
    id: "page-1",
    src: "https://example.com/pages/1-1200w.jpg",
    srcset:
      "https://example.com/pages/1-600w.jpg 600w, https://example.com/pages/1-1200w.jpg 1200w, https://example.com/pages/1-2400w.jpg 2400w",
    title: "Page 1",
    width: 1200,
  },
];
```

There is no `sizes`. A browser needs it because it picks a candidate before the layout exists, whereas the viewer measures the viewport before it loads a page and works out the width itself: the width of the page slot, which is half the viewport in double-page mode unless the page is a [spread](#pages-that-are-a-whole-spread), times `devicePixelRatio`. When the page fits its height and has `width` and `height`, the width follows from the slot height and the aspect ratio instead, capped at the slot width. Without them the slot width is used.

The selection follows the browser rule. For `w` candidates the viewer takes the smallest one at least as wide as the required width, or the largest one when none is. For `x` candidates it takes the smallest density at or above `devicePixelRatio`, or the largest one. A list that mixes `w` and `x` is invalid, as in HTML.

The pinch zoom scale is not part of the required width, so zooming in neither reloads a page nor changes its rendition. Resizing does: when the viewport grows, or the view mode or fit mode changes, a page whose rendition is now too small fetches a larger one and keeps drawing the image it has until the larger one is decoded. The selection only moves up. A page that already holds a larger image keeps it and is drawn scaled down, and nothing is fetched again to get a smaller one.

`src` stays required: it is the image loaded when a page has no `srcset` or the list yields no valid candidate. A page `placeholder` is not a rendition. It is drawn while the first image of the page loads and plays no part in the selection or in an upgrade.

The `url` that [plugin hooks](#plugins) receive is the chosen candidate, or `src` when there is none, and an upgrade runs the hooks again for the larger one.

Whichever image is fetched, it is decoded no wider than the required width rather than at the size of the file, because the decoded bitmaps, not the downloaded bytes, are what runs a phone out of memory. A page that has only a 4000-pixel `src` is held as a bitmap as wide as its slot on a phone, not as a 4000-pixel one. An image narrower than the required width is decoded at its own size and never scaled up. The viewer reads the width from the header of a JPEG, PNG, GIF, WebP, or AVIF file; an image in another format, or one the browser can decode only through an image element, is decoded at its full size. When the slot grows past the decoded width, the page is decoded again from the data it already has, without a new request, unless the larger slot selects a larger candidate, which is fetched instead. A slot that shrinks keeps the wider bitmap.

## Pages without an image

A page the application draws itself, such as a page set in type, an HTML panel, or a page rendered from a PDF by a library of your own, has no image for the viewer to load and needs no `src`. Its type extends `PageMetadata`, which holds what every page has: an `id`, an accessible `title`, and the optional `width`, `height`, and `layout`. Add the fields your renderer reads, and pass `renderPage` to `Viewport`:

```tsx
import * as ComicViewer from "@publira/comic-viewer";
import type { PageMetadata } from "@publira/comic-viewer";

interface TextPage extends PageMetadata {
  body: string;
}

const pages: TextPage[] = [
  { body: "This volume began as…", id: "afterword", title: "Afterword" },
];

export function Reader() {
  return (
    <ComicViewer.Root pages={pages}>
      <ComicViewer.Viewport
        renderPage={(page: TextPage) => (
          <ComicViewer.ViewportPage>
            <article>{page.body}</article>
          </ComicViewer.ViewportPage>
        )}
      />
      <ComicViewer.PageNavigation />
    </ComicViewer.Root>
  );
}
```

`Viewport` accepts pages without `src` only when it is given `renderPage` and no page template, because that is the form in which it loads nothing. Without `renderPage`, it loads the image of each page, whether or not a page template is passed as `children`, so TypeScript requires the pages to be `ImagePage`. Passing `renderPage` together with a page template throws an error, since only one of them can draw the page. Annotate the parameter of `renderPage`, or write `ComicViewer.Viewport<TextPage>`, to give the page type; an unannotated parameter is typed as `ViewerPage`.

`ViewportPage` can wrap what `renderPage` returns, as it does above: it carries the `pcv-page` class and the `data-page-side` and `data-page-layout` attributes, so a drawn page meets its facing page at the gutter as an image page does. The pages ride the same page rail as image pages: they slide on a turn and follow the finger during a swipe, and the rail draws the spreads before and after the one on screen as well, so `renderPage` is called for those pages too. The [plugin hooks](#plugins), `onPageLoadError`, and `usePageLoadState` do not apply, because the viewer loads nothing for these pages. `renderPage` draws every page of its viewport, so a document that mixes drawn pages with images draws the images in `renderPage` too.

The rail of such a viewport is styled through the `pcv-viewport-track` and `pcv-viewport-page-set` classes, which `default.css` already does, or through a layout template whose `ViewportPageSlot` is left empty, as in the [Tailwind CSS](#tailwind-css) setup; `renderPage` then draws each page inside its slot:

```tsx
<ComicViewer.Viewport
  renderPage={(page: TextPage) => (
    <ComicViewer.ViewportPage>
      <article>{page.body}</article>
    </ComicViewer.ViewportPage>
  )}
>
  <ComicViewer.ViewportTrack className="…">
    <ComicViewer.ViewportPageSet className="…">
      <ComicViewer.ViewportPageSlot className="…" />
    </ComicViewer.ViewportPageSet>
  </ComicViewer.ViewportTrack>
</ComicViewer.Viewport>
```

## Lazy page metadata

Pass the whole `pages` array when the list is short and its URLs are stable. For a long document, for URLs that expire, or for a list that grows as the reader advances, give the viewer a `pageCount` and a `resolvePage` function instead: it then asks for the metadata of a page only as the reader approaches it.

```tsx
<ComicViewer.Root
  pageCount={200}
  resolvePage={async (index, { signal }) => {
    const response = await fetch(`/api/pages/${index}`, { signal });
    return (await response.json()) as ViewerPage;
  }}
>
  <ComicViewer.Viewport />
  <ComicViewer.Toolbar />
  <ComicViewer.PageNavigation />
</ComicViewer.Root>
```

`pageCount` is the length of the document rather than the number of pages resolved so far, so navigation, the progress track, and the page status count every page from the start and the reader can jump anywhere immediately. A viewer needs `pages`, `pageCount`, or both: one given nothing but a resolver would have no idea how many pages to resolve, and its props type rejects that pair rather than leaving it to hold an empty document. A component that passes a page list on to the viewer can take the same pair as `ViewerPageListProps` and hand it straight through.

`pageResolveOverscan` decides which pages are asked for, and nothing else: the viewer requests the metadata of the unresolved pages within that many of the current index, four on either side by default, which keeps the next spread ready before the reader turns to it. Widen it to ask further ahead of the reader, at the cost of requesting pages the reader may never reach.

How long a resolved page keeps its metadata is a second, wider window. A page keeps it while it stays within `pageResolveOverscan` of the current index or within the reach of the viewport, whichever is further — the viewport renders the spread before and the spread after the one on screen, and lags a whole spread behind while a page turn runs, so it reaches five pages past the current index. That floor is what keeps a narrow `pageResolveOverscan` from turning the spread a page turn is leaving behind into placeholders.

Past that window the metadata is dropped and an unfinished request for the page is aborted through the `AbortSignal` the resolver was given. A page returned to much later is therefore resolved again instead of reused, and a signed URL that has expired in the meantime is reissued rather than failing to load. The one thing kept is which pages are a [whole spread](#pages-that-are-a-whole-spread), so forgetting such a page leaves the pages after it in the spreads they were in.

A resolver that returns `undefined` leaves the page unresolved, and one that rejects reports the failure through `onPageResolveError`. Neither is asked again on its own until the page leaves that window and comes back into it, so a failing page cannot become a request loop. A rejected page can also be asked for again on request, through the `retry` that `usePageResolveState` returns for it, which is how a [pending page](#pending-pages) recovers from a transient network error without the reader having to move away and back.

`pages` and `resolvePage` work together: an entry given in `pages` is used as it is, and the resolver is asked only for the indices it leaves out, which is enough to serve the first pages from the document that rendered the viewer and resolve the rest.

Through `useViewerContext()`, `pages` holds one entry per page of the document, `undefined` while that page is unresolved, and `pageCount` gives the total.

### Preloading page images

Resolved metadata is not a loaded page: the viewer fetches and decodes the images of the spreads its viewport can render, which are the spread on screen and the ones before and after it. `imagePreloadSpreads` widens that window by whole spreads in each direction. It defaults to `0`, which loads nothing the viewport cannot show, and an application that would rather spend bandwidth than have the reader wait raises it:

```tsx
<ComicViewer.Root imagePreloadSpreads={2} pages={pages}>
  <ComicViewer.Viewport />
</ComicViewer.Root>
```

A preloaded image is cached and evicted on the same terms as the ones on screen: it is kept until it leaves this wider window, so turning a page onto a preloaded spread draws it without a fetch, and turning back to a spread still inside the window costs nothing either.

A viewer that React's `<Activity>` hides, as a framework does with a route the reader has navigated away from, releases every image it holds while it is hidden, and loads the pages of its window again once it is shown. What it keeps is the reader's place, so the reader returns to the spread they left.

Preloading never delays the spread the reader is waiting for. The extra loads are queued behind the loads of the rail and start only once those have settled, and a page the reader moves away from before its turn comes is dropped, while one already in flight is aborted through the same `AbortSignal` the pipeline threads through `resolvePage`, `customFetch`, and the built-in fetch. The window still only reaches pages whose metadata is resolved, so with `resolvePage` it is `pageResolveOverscan` that decides how far ahead there is anything to preload at all.

### Pending pages

A page whose metadata is still being resolved keeps its place in the spread. `Viewport` renders `ViewportPendingPage` for it, which carries the `pcv-page-pending` class, `data-page-status="pending"`, and `aria-busy`. Pass `renderPendingPage` to render a skeleton of your own instead.

```tsx
<ComicViewer.Viewport
  renderPendingPage={(index) => <PageSkeleton pageNumber={index + 1} />}
/>
```

`usePageResolveState(index)` reports where a page stands in metadata resolution: its `status` (`"idle"`, `"resolving"`, `"resolved"`, or `"error"`), the last failure as `error`, and a `retry` function. `"idle"` covers a page not asked for yet as well as one the resolver returned `undefined` for, and only an `"error"` page can be retried: `retry` asks the resolver again, keeps the previous `error` while the request is on its way, and does nothing for a page in any other state. A retry is never made automatically, so a page that keeps failing waits for the next call.

```tsx
import * as ComicViewer from "@publira/comic-viewer";

function PendingPage({ index }: { index: number }) {
  const { retry, status } = ComicViewer.usePageResolveState(index);

  return (
    <ComicViewer.ViewportPendingPage>
      {status === "error" && (
        <div role="alert">
          <p>Page {index + 1} could not be loaded.</p>
          <button onClick={retry} type="button">
            Try again
          </button>
        </div>
      )}
    </ComicViewer.ViewportPendingPage>
  );
}

<ComicViewer.Viewport
  renderPendingPage={(index) => <PendingPage index={index} />}
/>;
```

The hook reads the state of any page of the viewer, so it works anywhere inside `ComicViewer.Root`, but call it from a component of its own as above rather than from the `renderPendingPage` callback itself. A failed page leaves `ViewportPendingPage` with `data-page-status="error"` in place of `"pending"` and without `aria-busy`, and `ViewportPageSlot` carries the same `data-page-status`, so a failed page can be styled apart from one still on its way.

### Growing the page list

When the length of the document is not known upfront, such as when the next chapter is loaded as the reader reaches it, keep passing `pages` and append to it from `onEndReached`. The viewer calls it once the current page comes within `endReachedThreshold` pages of the end, two by default, and calls it again only after the page count has changed, so a consumer with nothing left to append is never asked in a loop.

```tsx
<ComicViewer.Root
  endReachedThreshold={3}
  onEndReached={loadNextChapter}
  pages={pages}
>
  <ComicViewer.Viewport />
</ComicViewer.Root>
```

## Tailwind CSS

To style the viewer with Tailwind CSS, do not import `default.css`; apply the layout utilities through `className` instead. The root and viewport need an explicit size, flex layout, and hidden overflow.

The [Tailwind CSS demo](https://demo-tw.comic-viewer.publira.dev/) is the maintained reference for this setup: it is built from the same primitives as the snippets below, and its source lives in [`apps/demo-tw`](https://github.com/publira/comic-viewer/tree/main/apps/demo-tw).

```tsx
import * as ComicViewer from "@publira/comic-viewer";

<ComicViewer.Root
  pages={pages}
  className="relative flex h-screen min-h-0 w-full min-w-0 overflow-hidden bg-neutral-950 text-neutral-100"
>
  <ComicViewer.Viewport className="group/viewport relative flex min-h-0 min-w-0 flex-1 touch-pan-y overflow-hidden data-[pannable]:cursor-grab data-[pannable]:touch-none data-[panning]:cursor-grabbing">
    <ComicViewer.ViewportTrack className="flex h-full w-[300%] shrink-0 basis-[300%] [transform:translateX(calc(-33.3333%_+_var(--pcv-drag-offset)))] data-[dragging]:transition-none data-[transition-state=active]:transition-transform data-[transition-state=active]:duration-[260ms] data-[transition-state=active]:ease-out data-[transition-state=active]:data-[slide-direction=left]:[transform:translateX(calc(-66.6667%_+_var(--pcv-drag-offset)))] data-[transition-state=active]:data-[slide-direction=right]:[transform:translateX(var(--pcv-drag-offset))]">
      <ComicViewer.ViewportPageSet className="flex h-full min-w-0 shrink-0 basis-1/3 data-[page-side=left]:justify-start data-[page-side=right]:justify-end data-[rail-slot=current]:[transform:translate(var(--pcv-pan-x,0),var(--pcv-pan-y,0))_scale(var(--pcv-zoom-scale,1))]">
        <ComicViewer.ViewportPageSlot className="flex min-w-0 flex-1 items-center justify-center data-[page-side=left]:justify-end data-[page-side=right]:justify-start data-[view-mode=double]:max-w-1/2 data-[view-mode=double]:basis-1/2 data-[view-mode=double]:data-[page-layout=spread]:max-w-full data-[view-mode=double]:data-[page-layout=spread]:basis-full">
          <ComicViewer.ViewportPage className="flex h-full w-full min-w-0 items-center justify-center data-[page-side=left]:justify-end data-[page-side=right]:justify-start">
            <ComicViewer.PageCanvas className="h-full max-w-full object-contain group-data-[page-fit-mode=actual]/viewport:h-auto group-data-[page-fit-mode=actual]/viewport:w-auto group-data-[page-fit-mode=actual]/viewport:max-w-none group-data-[page-fit-mode=width]/viewport:h-auto group-data-[page-fit-mode=width]/viewport:w-full group-data-[page-fit-mode=width]/viewport:max-w-none" />
          </ComicViewer.ViewportPage>
        </ComicViewer.ViewportPageSlot>
      </ComicViewer.ViewportPageSet>
    </ComicViewer.ViewportTrack>
  </ComicViewer.Viewport>
  <ComicViewer.Toolbar className="absolute inset-x-0 bottom-0 z-10 flex items-center gap-2 bg-linear-to-t from-black/80 via-black/55 to-transparent px-3 pt-8 pb-3 transition duration-150 ease-out aria-hidden:translate-y-2 aria-hidden:opacity-0">
    <ComicViewer.PageProgress className="mx-auto min-w-0 shrink basis-3/5">
      <ComicViewer.PageProgressSlider className="block h-3.5 w-full cursor-pointer appearance-none bg-transparent p-0 [--pcv-page-progress-fill-direction:to_right] rtl:[--pcv-page-progress-fill-direction:to_left] [&::-moz-range-thumb]:size-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-neutral-100 [&::-moz-range-track]:h-1 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-black/65 [&::-moz-range-track]:[background-image:linear-gradient(var(--pcv-page-progress-fill-direction),var(--color-neutral-100)_var(--pcv-page-progress-fill),transparent_var(--pcv-page-progress-fill))] [&::-webkit-slider-runnable-track]:h-1 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-black/65 [&::-webkit-slider-runnable-track]:[background-image:linear-gradient(var(--pcv-page-progress-fill-direction),var(--color-neutral-100)_var(--pcv-page-progress-fill),transparent_var(--pcv-page-progress-fill))] [&::-webkit-slider-thumb]:-mt-[0.3125rem] [&::-webkit-slider-thumb]:size-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-0 [&::-webkit-slider-thumb]:bg-neutral-100" />
      <ComicViewer.PageStatus className="mt-1.5 block text-center text-sm" />
    </ComicViewer.PageProgress>
  </ComicViewer.Toolbar>
  <ComicViewer.PageNavigation className="pointer-events-none absolute inset-0 z-10 transition duration-150 ease-out aria-hidden:translate-y-2 aria-hidden:opacity-0">
    <ComicViewer.PreviousPageButton className="pointer-events-auto absolute start-3 top-1/2 rounded-full bg-black/60 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50" />
    <ComicViewer.NextPageButton className="pointer-events-auto absolute end-3 top-1/2 rounded-full bg-black/60 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50" />
  </ComicViewer.PageNavigation>
</ComicViewer.Root>;
```

None of this is decoration. The rail is three spreads wide, so `w-[300%]` and the `translateX(…)` transforms are what a page turn moves, and `--pcv-drag-offset` is what follows a finger during one; the transition is limited to `data-[transition-state=active]` so that only a settling turn animates and a drag tracks the pointer. The zoom and pan transform is limited to `data-[rail-slot=current]`, because only the spread the reader is on is zoomed, and `touch-pan-y` leaves vertical scrolling to the browser while a horizontal drag turns the page, until `data-[pannable]:touch-none` hands every drag on a page larger than the viewport to the viewer. The page fit modes are reported on `Viewport`, as [the viewport element](#the-viewport-element) describes, so `PageCanvas` reads them through the `group/viewport` variants. `Toolbar` and `PageNavigation` report their shared visibility as `aria-hidden` and `inert`, and nothing else, so without `default.css` they would stay on screen permanently and the `aria-hidden` variant, which matches only the hidden state, is what hides them. `inert` already blocks pointer and keyboard access while hidden, so the utilities only have to cover the visual side. [Reader control visibility](#reader-control-visibility) describes when that state changes.

In double-page mode the rail reports the half of the spread a page takes as `data-page-side="left"` or `data-page-side="right"`, on `ViewportPageSlot` and `ViewportPage`, and on `ViewportPageSet` while it holds a single page. The side follows the parity of the page's offset from `spreadStartIndex`, so an unpaired page keeps the side it would have had in a printed book: with `spreadStartIndex={1}` the cover faces the page after it instead of sharing its side. The attribute is absent in single-page mode, where a page has no facing half. Align each page against the edge of its half that faces the gutter, as the example does, so the two pages of a spread meet at the centre line instead of drifting apart on a viewport wider than the pages.

A page declared with `layout: "spread"` covers both halves at once, so it reports no `data-page-side` at all and carries `data-page-layout="spread"` on `ViewportPageSlot` and `ViewportPage` in both view modes. The `data-[page-layout=spread]` variants in the example are what give it back the half that the double-page basis would otherwise take; the pair of variants keeps them ahead of the plain `data-[view-mode=double]` ones they override.

Use `className` on the other components to style their controls. For page markup that keeps the viewer loading, decoding, and virtualization pipeline, provide a page template with the public `ViewportPage` and `PageCanvas` primitives:

```tsx
<ComicViewer.Viewport className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden">
  <ComicViewer.ViewportPage className="flex h-full w-full min-w-0 items-center justify-center">
    <ComicViewer.PageCanvas className="h-full max-w-full object-contain" />
  </ComicViewer.ViewportPage>
</ComicViewer.Viewport>
```

`PageCanvas` receives the current page and decoded image from `Viewport`, so it must be used in a viewport page template. Use `renderPage` when you need to render page content entirely independently of the built-in image pipeline, as [pages without an image](#pages-without-an-image) describes.

## Page loading state and errors

`Viewport` loads, transforms, and decodes every page it manages. Pass `onPageLoadError` to observe a failure, and read `usePageLoadState()` inside a page template to render a loading or error state.

```tsx
<ComicViewer.Viewport
  onPageLoadError={({ cause, index, page, stage }) => {
    reportError(cause, { pageId: page.id, index, stage });
  }}
/>
```

Each failure reports the `page` it belongs to, its zero-based `index`, the `stage` that failed, and the original error as `cause`:

- `"fetch"` — the built-in `fetch` rejected or returned a non-OK response, or a `customFetch` hook threw.
- `"transform"` — a `beforeFetch` or `afterFetch` hook threw.
- `"decode"` — the fetched data could not be decoded as an image.
- `"image-transform"` — an `afterDecode` hook threw.

`usePageLoadState()` exposes the same failure to the page template, together with the page's `status` (`"idle"`, `"loading"`, `"loaded"`, or `"error"`), whether a `placeholder` is currently drawn, and a `retry` function that starts a new attempt for a failed page. A failed page is not retried automatically, so nothing is refetched until `retry` is called or the page is evicted from the cache and scrolled back into view.

```tsx
import * as ComicViewer from "@publira/comic-viewer";

function Page() {
  const { error, retry, status } = ComicViewer.usePageLoadState();

  return (
    <ComicViewer.ViewportPage>
      <ComicViewer.PageCanvas />
      {status === "error" && (
        <div role="alert">
          <p>This page could not be loaded ({error?.stage}).</p>
          <button onClick={retry} type="button">
            Try again
          </button>
        </div>
      )}
    </ComicViewer.ViewportPage>
  );
}

<ComicViewer.Viewport>
  <Page />
</ComicViewer.Viewport>;
```

A page's `placeholder` stays on the canvas while the full-resolution image loads and after it fails, so a retry never blanks the viewport. `PageCanvas` reflects the same state through `data-page-status`, `data-placeholder`, and `aria-busy`, which is set until the full page is drawn or the load fails.

Pages rendered through `renderPage` bypass this pipeline entirely: they stay `"idle"` and never report an error, because the consumer loads their content.

## Page navigation

`ComicViewer.PageNavigation` provides accessible previous-page and next-page controls. Buttons are disabled at the first and last spread, and the control order follows the reader's direction. `ComicViewer.Toolbar` is its sibling and holds the reading progress: `PageProgressSlider`, which scrubs to any page, and `PageStatus`, which reports the currently visible page or range.

For a custom arrangement, compose `PreviousPageButton`, `NextPageButton`, `PageProgress`, `PageProgressSlider`, `PageProgressTrack`, and `PageStatus` as children. These components render only semantic HTML and class names, leaving visual styling to the consumer.

```tsx
<ComicViewer.Toolbar className="reader-toolbar">
  <ComicViewer.PageProgress>
    <ComicViewer.PageProgressSlider className="progress-slider" />
    <ComicViewer.PageStatus />
  </ComicViewer.PageProgress>
</ComicViewer.Toolbar>
<ComicViewer.PageNavigation className="reader-controls">
  <ComicViewer.PreviousPageButton>Back</ComicViewer.PreviousPageButton>
  <ComicViewer.NextPageButton>Forward</ComicViewer.NextPageButton>
</ComicViewer.PageNavigation>
```

### Scrubbing to a page

`PageProgressSlider` is a native `<input type="range">`, so it is operated with the arrow keys, <kbd>Home</kbd>, and <kbd>End</kbd> as well as by dragging its thumb, and it is disabled while a document holds a single reading position. It counts in the navigable indices `goTo` takes, from `minIndex` to `maxIndex`, so [a start or an end page](#start-and-end-pages) is a position on it like a page of the document is, and `aria-valuetext` names the page under the thumb rather than reading out the index. In double-page mode every value it comes to rest on snaps to the page its spread starts from, `spreadStartIndex` included, so the slider lands on the same indices the page-turn controls do.

By default `aria-valuetext` uses the English labels `PageStatus` shows, such as `Page 3 of 10`. Give the slider the `format` function you give `PageStatus` and it announces the page under the thumb in the reader's own words, at rest and during a drag alike. It receives the same `PageStatusValue` and returns a string, since the attribute cannot hold markup; an explicit `aria-valuetext` still takes precedence over it. `PageStatus` sets `dir="auto"`, so a label that starts with a number is laid out in the direction of its own text rather than reordered by the `rtl` the toolbar lays its controls out in.

```tsx
const formatPageStatus = ({
  firstPage,
  lastPage,
  pageCount,
}: PageStatusValue) =>
  firstPage === lastPage
    ? `${firstPage} / ${pageCount} ページ`
    : `${firstPage}〜${lastPage} / ${pageCount} ページ`;

<ComicViewer.PageProgress aria-label="読書の進み具合">
  <ComicViewer.PageProgressSlider format={formatPageStatus} />
  <ComicViewer.PageStatus format={formatPageStatus} />
</ComicViewer.PageProgress>;
```

A drag moves the thumb with the pointer or the finger rather than from one index to the next, and the pages move with it: the rail is dragged the way a swipe drags it, so a thumb resting between two spreads shows the part of the next spread it has moved into, and `PageStatus` and `PageProgressTrack` name the spread nearest the thumb. On release the rail slides on from where the thumb left it to that nearest spread, without waiting for images the drag already had on screen, and the thumb moves to that spread's place along with it, over the same time and on the same curve, rather than jumping there. The reading position is committed once, on release, so `onIndexChange` is called for the page the reader settles on instead of at every position the thumb passes over, and a controlled `currentIndex` does not pull the pages back while the drag lasts. The reader controls stay held for the length of a drag, so a finger that leaves the toolbar mid-drag does not let them hide.

`useViewerContext()` reports the drag as `scrubPosition`, in navigable indices and anywhere between two of them, or `null` while no drag is in progress, and `setScrubPosition` moves it, for a custom scrubbing control that commits the spread it ends nearest to with `goTo` the way the slider does.

`PageProgressTrack` remains a display-only `<progress>` element. Compose it in place of the slider for a reading progress that accepts no input, or next to it to paint the two separately:

```tsx
<ComicViewer.Toolbar>
  <ComicViewer.PageProgress>
    <ComicViewer.PageProgressTrack className="progress-bar" />
    <ComicViewer.PageStatus />
  </ComicViewer.PageProgress>
</ComicViewer.Toolbar>
```

Without `default.css`, style the slider through `::-webkit-slider-runnable-track`, `::-moz-range-track`, `::-webkit-slider-thumb`, and `::-moz-range-thumb`. The slider sets `--pcv-page-progress-fill` to the share of the document its thumb rests at, as a percentage, for a track that paints the part behind it.

### Reader setting toggles

`ViewModeToggle`, `ReadingDirectionToggle`, and `PageFitModeToggle` drive the settings `useViewerContext` exposes, so a toolbar does not have to wire the setters and the pressed state by hand. Each is an independent named export that the default `Toolbar` never renders: they reach the tree only where you place them, and a reader that leaves them out pays nothing for them.

Like the navigation buttons they render a semantic `<button>` with a class name and no icon, take their visual content through `children`, and accept `className`, `aria-label`, and an `onClick` that can `preventDefault` to cancel the change.

```tsx
<ComicViewer.Toolbar className="reader-toolbar">
  <ComicViewer.ViewModeToggle>Spread</ComicViewer.ViewModeToggle>
  <ComicViewer.ReadingDirectionToggle />
  <div role="group" aria-label="Page fit">
    <ComicViewer.PageFitModeToggle mode="height" />
    <ComicViewer.PageFitModeToggle mode="width" />
    <ComicViewer.PageFitModeToggle mode="actual" />
  </div>
</ComicViewer.Toolbar>
```

- `ViewModeToggle` switches between `"single"` and `"double"`, and reports the mode through both `aria-pressed` and `data-view-mode`. It disables itself while the viewport is narrower than `doublePageThreshold`, which `useViewMode` reports through `isDoublePageAvailable`, so it never offers a spread the layout would drop again.
- `ReadingDirectionToggle` switches between `"rtl"` and `"ltr"` and reports the current direction through `data-reading-direction`. Neither direction is the pressed state of the other, so its default label names the direction instead.
- `PageFitModeToggle` sets `"height"`, `"width"`, or `"actual"`. Given a `mode` it selects that mode and reports through `aria-pressed` whether it is the current one, which composes into a group you build yourself; given none, a single button cycles through the three. Either way the current mode is on `data-page-fit-mode`.

`default.css` gives them no more than the pill the navigation buttons wear when they sit inside `Toolbar`, with a touch target that reaches past the pill to 2.75rem; style them with your own classes or utilities anywhere else.

Crossing the double-page threshold still sets the view mode, so a narrow viewport falls back to a single page and a wide one returns to a spread. A resize that leaves the threshold on the same side no longer overrides the mode, so a choice made through the toggle survives it.

### Reader control visibility

`Toolbar` and `PageNavigation` share one visibility state. Both start hidden, and a click or tap on the viewport away from the page-turn edges reveals them; a zoomed or actual-size page reveals them from anywhere. Another click, or a two-second pause, hides them again. Pressing <kbd>Enter</kbd> or <kbd>Space</kbd> on the focused viewport does the same from the keyboard. While hidden, both are `inert` and outside the accessibility tree, so their controls cannot be focused or read.

The countdown does not run while a pointer rests on either container or focus sits inside one, so the controls cannot vanish mid-interaction. A touch reports the same hold for the length of the tap, so releasing a button starts a fresh countdown rather than letting a spent one run out.

Read `areControlsVisible` and call `toggleControls` from `useViewerContext` to drive the same state from your own controls, and `holdControls(true)` / `holdControls(false)` in balanced pairs to suspend and restart the countdown around your own container. `PageProgress` also takes a `visible` prop when it needs to hide independently of its container.

`Toolbar` sets `dir` and `data-reading-direction` from the reader's direction, so its controls lay out along the reading direction and the reading progress runs toward the page the reader is heading for: leftward in `rtl`, rightward in `ltr`. `PageProgressTrack` fills that way on its own, and `PageProgressSlider` moves its thumb that way, so a drag toward the next page follows the direction of the page turn.

## Plugins

Pass plugins through the `plugins` prop to customize the page data pipeline. Use `ComicViewer.definePlugin` for type inference. The `url` a hook receives is the image the viewer chose to load: the `srcset` candidate for the size the page is drawn at, or `src` when the page has no usable `srcset`. When the page slot grows past that candidate, the page is loaded again with a larger one, so the hooks run once more for it. Hooks run in registration order:

- `beforeFetch` receives `{ url, signal, page }` and can replace the page URL.
- `customFetch` receives `{ url, signal, page }` and `next`, and can supply the page data instead of the built-in `fetch`. Hooks nest in registration order: `next` runs the following plugin's hook, or the built-in `fetch` after the last one, so a returned buffer is used as is and a hook that returns nothing defers to `next`.
- `afterFetch` receives `{ url, signal, page, buffer }` and can transform the fetched `ArrayBuffer`, for example to decrypt a page. Each returned buffer is passed to the following hook.
- `afterDecode` receives `{ url, signal, page, image }` and can replace the decoded image. Each returned image is passed to the following hook. Its `url` is the chosen candidate rather than a URL `beforeFetch` replaced.
- `onPageChange` receives the current page index and total number of pages.

Because an earlier `customFetch` wraps the later ones, a caching plugin registered before an authenticated-fetch plugin serves cached pages itself and calls `next()` for the rest, which the authenticated plugin fetches. The chain runs at most once per page load, so a hook that awaits `next()` and returns nothing uses the buffer `next()` produced:

```tsx
const cachePlugin = ComicViewer.definePlugin({
  name: "cache",
  customFetch: async ({ url }, next) => {
    const cached = await cache.get(url);
    if (cached) return cached;

    const buffer = await next();
    await cache.set(url, buffer);
    return buffer;
  },
});

const authPlugin = ComicViewer.definePlugin({
  name: "auth",
  customFetch: async ({ signal, url }) => {
    const response = await fetch(url, { headers: authHeaders, signal });
    return response.arrayBuffer();
  },
});

<ComicViewer.Root pages={pages} plugins={[cachePlugin, authPlugin]} />;
```

`afterDecode` runs after the viewer has decoded the page, so a plugin that draws on a page or reads its pixels does not decode it a second time. A hook that returns nothing leaves the image as it was, which is what an analysis hook wants; one that returns an image hands the viewer the image it drew, without the lossy re-encode that transforming the buffer would need:

```tsx
const watermarkPlugin = ComicViewer.definePlugin({
  name: "watermark",
  afterDecode: ({ image }) => {
    const canvas = document.createElement("canvas");
    canvas.height =
      "naturalHeight" in image ? image.naturalHeight : image.height;
    canvas.width = "naturalWidth" in image ? image.naturalWidth : image.width;

    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0);
    context.fillText("PUBLIRA DEMO", canvas.width - 40, canvas.height - 48);

    return createImageBitmap(canvas);
  },
});
```

The image is an `ImageBitmap` wherever the browser can decode the page with `createImageBitmap`, and an `HTMLImageElement` where it falls back to an image element, which is what `DecodedPageImage` covers and why the size is read through `naturalWidth` when it is there. Both are drawable by `drawImage`, so a hook that only draws needs no branch of its own.

The image is [decoded at the size the page is drawn at](#responsive-page-images), not at the size of the file, so a hook that reads pixels or draws at pixel coordinates works in the drawn resolution. Its width is the one to measure against, as the example above does. When the page is decoded again for a larger slot, `afterDecode` runs again on the wider image, while the fetch hooks do not run, since the data is not fetched again.

The viewer owns the decoded image. It releases the image a hook replaces, so a hook must not keep drawing from an image it has handed back a replacement for, and it releases the replacement in turn once the page leaves the cache. A hook that throws reports the failure as the `"image-transform"` stage of [a page load error](#page-loading-state-and-errors), and the viewer releases the image it was holding.

A page `placeholder` is decoded outside this pipeline, as it is fetched outside the rest of it, so a preview is never watermarked or transformed.

```tsx
import * as ComicViewer from "@publira/comic-viewer";

const decryptionPlugin = ComicViewer.definePlugin({
  name: "decrypt-pages",
  afterFetch: async ({ buffer }) => decryptPage(buffer),
});

export function SecureReader() {
  return (
    <ComicViewer.Root pages={pages} plugins={[decryptionPlugin]}>
      <ComicViewer.Viewport />
    </ComicViewer.Root>
  );
}
```
