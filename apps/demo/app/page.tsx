import Link from "next/link";

import { ComicViewerDemo } from "./_components/comic-viewer-demo";
import { basicSamplePages } from "./_components/sample-pages";
import { SourceCodePanel } from "./_components/source-code-panel";

import styles from "./page.module.css";

const sourceCode = `import * as ComicViewer from "@publira/comic-viewer";

export const Reader = ({ pages }) => (
  <ComicViewer.Root pages={pages}>
    <ComicViewer.Viewport />
    <ComicViewer.Toolbar />
    <ComicViewer.PageNavigation />
  </ComicViewer.Root>
);`;

const Home = () => (
  <main className={styles.main}>
    <div className={styles.container}>
      <section aria-labelledby="reader-guide" className={styles.guide}>
        <h2 id="reader-guide">How to read this comic</h2>
        <dl>
          <div>
            <dt>Turn the page</dt>
            <dd>
              This comic reads from right to left. Click or tap the left edge
              for the next page and the right edge to go back. On a touchscreen,
              you can also drag the page to the right for the next one.
            </dd>
          </div>
          <div>
            <dt>Show the controls</dt>
            <dd>
              Click or tap the center of the page to show the page buttons and
              the progress slider, and again to hide them.
            </dd>
          </div>
          <div>
            <dt>Use the keyboard</dt>
            <dd>
              Press <kbd>Tab</kbd> until the reader is focused. The left arrow
              key turns to the next page and the right arrow key goes back.{" "}
              <kbd>Enter</kbd> or <kbd>Space</kbd> shows the controls.
            </dd>
          </div>
        </dl>
      </section>
      <ComicViewerDemo pages={basicSamplePages} />
      <section className={styles.description}>
        <h2>Basic image loading</h2>
        <p>
          Each page uses a normal JPEG URL together with its own low-resolution
          placeholder. The viewer displays the muted, blurred placeholder while
          the full image is loading.
        </p>
        <p>
          The pages here are numbered so that their order is easy to follow. To
          judge lettering, page edges, and the gutter, open the{" "}
          <Link href="/features/sample-comic">sample comic</Link>.
        </p>
      </section>
      <SourceCodePanel code={sourceCode} />
    </div>
  </main>
);

export default Home;
