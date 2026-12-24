import { DemoLink } from "#components/demo-link";
import { PageSetReader } from "#components/page-set-reader";
import { SourceCodePanel } from "#components/source-code-panel";

import { ImageErrorsComicViewer } from "./_components/image-errors-comic-viewer";

import styles from "./page.module.css";

const sourceCode = `import * as ComicViewer from "@publira/comic-viewer";

const messages = {
  decode: "could not be decoded",
  fetch: "could not be fetched",
};

const PageFailure = () => {
  const { error, retry, status } = ComicViewer.usePageLoadState();

  if (status !== "error") {
    return null;
  }

  const handleRetry = (event) => {
    // The button goes away with the failure, so the focus moves to the reader
    // and the arrow keys keep turning pages.
    event.currentTarget.closest(".pcv-viewport").focus({ preventScroll: true });
    retry();
  };

  return (
    <div className="page-failure" role="alert">
      <p>
        The image of {error.page.title}{" "}
        {messages[error.stage] ?? "could not be loaded"}.
      </p>
      <button onClick={handleRetry} type="button">
        Retry {error.page.title}
      </button>
    </div>
  );
};

export const Reader = ({ pages }) => (
  <ComicViewer.Root pages={pages}>
    <ComicViewer.Viewport
      onPageLoadError={({ cause, index, stage }) => {
        // Called once per failed attempt. Nothing is retried on its own.
        console.error("Page image failed", { cause, index, stage });
      }}
    >
      {/* The page rail, which a page template alone would replace. */}
      <ComicViewer.ViewportTrack>
        <ComicViewer.ViewportPageSet>
          <ComicViewer.ViewportPageSlot>
            {/* The failure covers the page, so the page is its containing block. */}
            <ComicViewer.ViewportPage style={{ position: "relative" }}>
              <ComicViewer.PageCanvas />
              <PageFailure />
            </ComicViewer.ViewportPage>
          </ComicViewer.ViewportPageSlot>
        </ComicViewer.ViewportPageSet>
      </ComicViewer.ViewportTrack>
    </ComicViewer.Viewport>
    <ComicViewer.Toolbar />
    <ComicViewer.PageNavigation />
  </ComicViewer.Root>
);`;

const ImageErrorsPage = () => (
  <main className={styles.main}>
    <div className={styles.container}>
      <PageSetReader list="readable" reader={ImageErrorsComicViewer} />
      <section className={styles.description}>
        <h2>Image load errors</h2>
        <p>
          Two pages of this document have valid metadata and still fail. The
          image request of Page 2 is rejected, and Page 3 is answered with data
          that is not an image. Both answers are made up in the browser by a{" "}
          <code>customFetch</code> plugin hook, so the failures appear on every
          visit and need no server to be down.
        </p>
        <p>
          The page template reads <code>usePageLoadState</code>. Once its{" "}
          <code>status</code> is <code>&quot;error&quot;</code>, the template
          covers that page with a message naming it and a button that calls{" "}
          <code>retry</code>. The <code>stage</code>
          of the <code>error</code> tells a failed request,
          <code>&quot;fetch&quot;</code>, from an image that could not be
          decoded, <code>&quot;decode&quot;</code>. The facing page stays
          readable, and pages turn as usual.
        </p>
        <p>
          The viewer does not load a failed page again on its own.
          <code>onPageLoadError</code> is called once per failed attempt, which
          the count below the reader shows: it stays where it is until a retry
          fails as well. Clear the checkbox of a failure and retry its page, and
          the image is drawn in place, with the reading position unchanged.
        </p>
        <p>
          A page already drawn keeps its image when its checkbox is turned back
          on. Move a few spreads away and return to have it loaded, and fail,
          again.
        </p>
        <p>
          Metadata that fails before there is an image to request is a separate
          case, which the <DemoLink href="/recipes/lazy">Lazy</DemoLink>
          recipe covers with <code>usePageResolveState</code>.
        </p>
      </section>
      <SourceCodePanel code={sourceCode} />
    </div>
  </main>
);

export default ImageErrorsPage;
