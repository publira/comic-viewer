import { PageSetReader } from "#components/page-set-reader";
import { SourceCodePanel } from "#components/source-code-panel";

import { LazyComicViewer } from "./_components/lazy-comic-viewer";
import { ChapterLength, FirstRequestCount } from "./_components/lazy-notes";

import styles from "./page.module.css";

const sourceCode = `import * as ComicViewer from "@publira/comic-viewer";
import { useCallback, useState } from "react";

const CHAPTER_LENGTH = 7;

const PendingPage = ({ index }) => {
  const { retry, status } = ComicViewer.usePageResolveState(index);

  return (
    <ComicViewer.ViewportPendingPage>
      {status === "error" && (
        <div role="alert">
          <p>Page {index + 1} could not be resolved.</p>
          <button onClick={retry} type="button">
            Try again
          </button>
        </div>
      )}
    </ComicViewer.ViewportPendingPage>
  );
};

export const Reader = () => {
  const [pageCount, setPageCount] = useState(CHAPTER_LENGTH);

  const resolvePage = useCallback(async (index, { signal }) => {
    // The endpoint signs the URL it hands back, and the viewer fetches the
    // page right after asking, while the signature is still valid.
    const response = await fetch(\`/api/pages/\${index}\`, { signal });

    return response.json();
  }, []);

  const loadNextChapter = useCallback(() => {
    setPageCount((count) => count + CHAPTER_LENGTH);
  }, []);

  return (
    <ComicViewer.Root
      imagePreloadSpreads={1}
      onEndReached={loadNextChapter}
      pageCount={pageCount}
      resolvePage={resolvePage}
    >
      <ComicViewer.Viewport
        renderPendingPage={(index) => <PendingPage index={index} />}
      />
      <ComicViewer.Toolbar />
      <ComicViewer.PageNavigation />
    </ComicViewer.Root>
  );
};`;

const LazyPage = () => (
  <main className={styles.main}>
    <div className={styles.container}>
      <PageSetReader list="readable" reader={LazyComicViewer} />
      <section className={styles.description}>
        <h2>Lazy page metadata</h2>
        <p>
          This reader is never handed a page list. It is given the number of
          pages it holds and a <code>resolvePage</code> function, and it asks
          for the metadata of a page only as the reader comes near it. The
          imaginary endpoint behind this demo waits more than a second before
          answering, so the pending placeholder a page shows while its metadata
          is on its way stays on screen long enough to see.
        </p>
        <p>
          Only the pages within <code>pageResolveOverscan</code> of the current
          one are asked for, four on either side by default, which is why the
          request count starts at <FirstRequestCount /> rather than at the
          length of the document. A request for a page the reader leaves far
          behind is aborted through the <code>AbortSignal</code> it was given,
          and its metadata is forgotten once the page is further away than both
          that window and the pages the viewport can still render, so a page
          returned to much later is resolved again and a signed URL that has
          expired in the meantime is reissued.
        </p>
        <p>
          Page images follow a window of their own.{" "}
          <code>imagePreloadSpreads</code> is <code>1</code> here, so the viewer
          fetches and decodes one spread beyond the ones it can render on either
          side of the reader. Those loads are queued behind the spread on screen
          and dropped when the reader moves away from them, so the count of
          decoded pages runs ahead of the three spreads the viewport holds
          without the current one waiting for them.
        </p>
        <p>
          A request that fails is not made again on its own, so a failing
          endpoint cannot turn into a request loop. Turn on{" "}
          <em>Fail page-metadata requests</em> and move a few spreads ahead: the
          pages asked for from then on report the failure through{" "}
          <code>usePageResolveState</code>, and the pending page this demo
          passes as <code>renderPendingPage</code> offers to try again. Turn the
          switch off and press <em>Try again</em>, and the page is asked for
          once more and drawn where it stood.
        </p>
        <p>
          The document also grows as it is read. It starts as the first chapter
          of <ChapterLength /> pages, and <code>onEndReached</code> appends the
          next chapter once the reader comes within two pages of the end, which
          the page count and the reading progress follow immediately.
        </p>
      </section>
      <SourceCodePanel code={sourceCode} />
    </div>
  </main>
);

export default LazyPage;
