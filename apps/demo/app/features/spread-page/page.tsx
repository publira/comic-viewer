import { ComicViewerDemo } from "#components/comic-viewer-demo";
import { PageSetReader } from "#components/page-set-reader";
import { ResizableReader } from "#components/resizable-reader";
import { SourceCodePanel } from "#components/source-code-panel";

import {
  SpreadPageNeighboursNotes,
  SpreadPageNumber,
} from "./_components/spread-page-notes";

import styles from "./page.module.css";

const sourceCode = `import * as ComicViewer from "@publira/comic-viewer";

const pages = [
  { id: "page-1", src: "/pages/1.jpg", title: "Page 1" },
  { id: "page-2", src: "/pages/2.jpg", title: "Page 2" },
  { id: "page-3", src: "/pages/3.jpg", title: "Page 3" },
  // One landscape image covering both halves of a printed sheet.
  {
    height: 1000,
    id: "page-4",
    layout: "spread",
    src: "/pages/spread.png",
    title: "Page 4",
    width: 1600,
  },
  { id: "page-5", src: "/pages/5.jpg", title: "Page 5" },
];

export const Reader = () => (
  <ComicViewer.Root pages={pages}>
    <ComicViewer.Viewport />
    <ComicViewer.Toolbar />
    <ComicViewer.PageNavigation />
  </ComicViewer.Root>
);`;

const SpreadPagePage = () => (
  <main className={styles.main}>
    <div className={styles.container}>
      <ResizableReader>
        <PageSetReader list="spreadPage" reader={ComicViewerDemo} />
      </ResizableReader>
      <section className={styles.description}>
        <h2>A page that is a whole spread</h2>
        <p>
          Page <SpreadPageNumber /> of this document is one landscape image
          covering both halves of a printed sheet, which{" "}
          <code>layout: &quot;spread&quot;</code> declares the way EPUB fixed
          layout does with <code>rendition:page-spread-center</code>. In
          double-page mode it takes a page set of its own at the full width of
          the viewport rather than being squeezed into one half, and it counts
          as both halves of its sheet, so <SpreadPageNeighboursNotes />.
        </p>
        <p>
          Pick a reader width of 640 px or less and the reader falls back to a
          single page: the spread is still shown whole, fitted to the width of
          the viewport, so a phone reader never sees half a picture. Turning the
          page steps over it as one unit in both modes, and the reading progress
          counts it as the one page of the document that it is.
        </p>
      </section>
      <SourceCodePanel code={sourceCode} />
    </div>
  </main>
);

export default SpreadPagePage;
