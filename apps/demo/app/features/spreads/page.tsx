import { CoverComicViewer } from "#components/comic-viewer-demo";
import { PageSetReader } from "#components/page-set-reader";
import { SourceCodePanel } from "#components/source-code-panel";

import { SpreadStartNotes } from "./_components/spreads-notes";

import styles from "./page.module.css";

const sourceCode = `import * as ComicViewer from "@publira/comic-viewer";

export const Reader = ({ pages, spreadStartIndex = 1 }) => (
  <ComicViewer.Root pages={pages} spreadStartIndex={spreadStartIndex}>
    <ComicViewer.Viewport />
    <ComicViewer.Toolbar />
    <ComicViewer.PageNavigation />
  </ComicViewer.Root>
);`;

const SpreadsPage = () => (
  <main className={styles.main}>
    <div className={styles.container}>
      <PageSetReader list="cover" reader={CoverComicViewer} />
      <section className={styles.description}>
        <h2>Cover before the spreads</h2>
        <p>
          <code>spreadStartIndex</code> is the page every spread is counted
          from. The default <code>0</code> pairs the pages from the very first
          one, while <SpreadStartNotes /> A page left unpaired at either end
          keeps the half of the spread it would have in a printed book instead
          of sitting in the middle.
        </p>
      </section>
      <SourceCodePanel code={sourceCode} />
    </div>
  </main>
);

export default SpreadsPage;
