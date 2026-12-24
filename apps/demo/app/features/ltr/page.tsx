import { LeftToRightComicViewer } from "#components/comic-viewer-demo";
import { PageSetReader } from "#components/page-set-reader";
import { SourceCodePanel } from "#components/source-code-panel";

import { LeftToRightNotes } from "./_components/left-to-right-notes";

import styles from "./page.module.css";

const sourceCode = `import * as ComicViewer from "@publira/comic-viewer";

export const Reader = ({ pages }) => (
  <ComicViewer.Root pages={pages} initialReadingDirection="ltr">
    <ComicViewer.Viewport />
    <ComicViewer.Toolbar />
    <ComicViewer.PageNavigation />
  </ComicViewer.Root>
);`;

const LeftToRightPage = () => (
  <main className={styles.main}>
    <div className={styles.container}>
      <PageSetReader list="readable" reader={LeftToRightComicViewer} />
      <section className={styles.description}>
        <h2>Left-to-right reading</h2>
        <p>
          The viewer reads from right to left by default, the <code>rtl</code>{" "}
          direction. With <code>initialReadingDirection</code> set to{" "}
          <code>ltr</code>, a spread starts on its left half, a page turn moves
          the reader to the right, and the navigation buttons swap sides to
          match. <LeftToRightNotes />
        </p>
      </section>
      <SourceCodePanel code={sourceCode} />
    </div>
  </main>
);

export default LeftToRightPage;
