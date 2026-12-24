import { sampleComicPages } from "#components/sample-comic-pages";
import { SourceCodePanel } from "#components/source-code-panel";

import { SampleComicViewer } from "./_components/sample-comic-viewer";

import styles from "./page.module.css";

const sourceCode = `import * as ComicViewer from "@publira/comic-viewer";

const ZOOM_STEP = 0.5;

const ZoomControls = () => {
  const { maxZoomScale, minZoomScale, resetZoom, setZoomScale, zoomScale } =
    ComicViewer.useViewerContext();

  return (
    <div>
      <button
        aria-label="Zoom out"
        disabled={zoomScale <= minZoomScale}
        onClick={() => setZoomScale(zoomScale - ZOOM_STEP)}
        type="button"
      >
        −
      </button>
      <output aria-label="Zoom scale">{Math.round(zoomScale * 100)}%</output>
      <button
        aria-label="Zoom in"
        disabled={zoomScale >= maxZoomScale}
        onClick={() => setZoomScale(zoomScale + ZOOM_STEP)}
        type="button"
      >
        +
      </button>
      <button disabled={zoomScale === 1} onClick={resetZoom} type="button">
        Reset zoom
      </button>
    </div>
  );
};

export const Reader = ({ pages }) => (
  <ComicViewer.Root pages={pages} initialReadingDirection="ltr">
    <ComicViewer.Viewport />
    <ComicViewer.Toolbar>
      <ComicViewer.PageProgress>
        <ComicViewer.PageProgressSlider />
        <ComicViewer.PageStatus />
      </ComicViewer.PageProgress>
      <ComicViewer.ViewModeToggle />
      <ZoomControls />
      <div role="group" aria-label="Page fit">
        <ComicViewer.PageFitModeToggle mode="height" />
        <ComicViewer.PageFitModeToggle mode="width" />
        <ComicViewer.PageFitModeToggle mode="actual" />
      </div>
    </ComicViewer.Toolbar>
    <ComicViewer.PageNavigation />
  </ComicViewer.Root>
);`;

const SampleComicPage = () => (
  <main className={styles.main}>
    <div className={styles.container}>
      <SampleComicViewer pages={sampleComicPages} />
      <section className={styles.description}>
        <h2>Judge the reader by a real page</h2>
        <p>
          Numbered pages show the order of the pages and little else. This
          six-page comic has what they lack, and it reads from left to right.
          Tap the page to reveal the controls, and look at the same page in
          single-page and double-page view, at each page fit, and zoomed in. To
          see it in the other examples, choose it as the page set there.
        </p>
        <ul>
          <li>
            Lettering: the dialogue should stay readable, and page 5 ends in a
            word set smaller and smaller.
          </li>
          <li>
            Page edges: the ink border on pages 2 and 5 runs along the very edge
            of the page, so a clipped edge loses its line. Page 2 also has
            lettering close to both sides.
          </li>
          <li>
            Gutter: pages 3 and 4 are one drawing cut in half. The kite string,
            the horizon, the moon, and the mast of the boat should cross the
            middle without a gap or a step.
          </li>
        </ul>
        <p>
          The story and the drawings are original to this project and come under
          its Apache License 2.0. A script generates every page as an SVG, and
          the lettering uses a font of your device, so its shapes vary a little
          between devices.
        </p>
      </section>
      <SourceCodePanel code={sourceCode} />
    </div>
  </main>
);

export default SampleComicPage;
