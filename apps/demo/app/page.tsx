import { ComicViewerDemo } from "./_components/comic-viewer-demo";
import { DemoLink } from "./_components/demo-link";
import { PageSetDescription } from "./_components/page-set-description";
import { PageSetReader } from "./_components/page-set-reader";
import {
  KeyboardDirections,
  PageTurnDirections,
} from "./_components/reading-directions";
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
              <PageTurnDirections />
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
              Press <kbd>Tab</kbd> until the reader is focused.{" "}
              <KeyboardDirections /> <kbd>Enter</kbd> or <kbd>Space</kbd> shows
              the controls.
            </dd>
          </div>
        </dl>
      </section>
      <PageSetReader list="readable" reader={ComicViewerDemo} />
      <section className={styles.description}>
        <h2>Basic image loading</h2>
        <p>
          Each page uses a normal image URL together with its own low-resolution
          placeholder. The viewer displays the muted, blurred placeholder while
          the full image is loading.
        </p>
        <p>
          <PageSetDescription /> Choose another page set at the top of the page,
          and every example that shows images follows it. For what to look for
          in the comic, open the{" "}
          <DemoLink href="/features/sample-comic">sample comic</DemoLink>.
        </p>
      </section>
      <SourceCodePanel code={sourceCode} />
    </div>
  </main>
);

export default Home;
