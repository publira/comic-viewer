import { DemoLink } from "#components/demo-link";
import { readDemoSource } from "#components/demo-source";
import { PageSetReader } from "#components/page-set-reader";
import { SourceCodePanel } from "#components/source-code-panel";

import { CompleteReader } from "./_components/complete-reader";
import { UnreliablePageNumber } from "./_components/complete-reader-notes";

const CompleteReaderPage = async () => {
  const source = await readDemoSource(
    "recipes/complete-reader/_components/complete-reader.tsx"
  );

  return (
    <main className="min-h-screen bg-slate-100 px-5 py-10 text-slate-950 sm:px-8 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <PageSetReader
          documentId="complete-reader-sample"
          list="readable"
          reader={CompleteReader}
        />
        <section className="rounded-xl border border-slate-300 bg-white p-5 text-sm leading-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <h2 className="font-semibold">A complete reader</h2>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            This reader carries one session from start to finish. Tap the page
            to show its controls, then turn pages, change the layout, zoom in,
            and fill the screen. The first request for Page{" "}
            <UnreliablePageNumber /> is made to fail, so that you can retry it
            in place. Reload at any point, and the reader opens where you left
            it.
          </p>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            The application owns three pieces of state:
          </p>
          <ul className="mt-2 list-disc space-y-1 ps-5 text-slate-600 dark:text-slate-300">
            <li>
              The <strong>reading position</strong>, passed as{" "}
              <code>currentIndex</code> and saved from{" "}
              <code>onIndexChange</code>. It is stored under a key of its own,
              apart from the{" "}
              <DemoLink className="underline" href="/recipes/progress">
                Progress
              </DemoLink>{" "}
              recipe.
            </li>
            <li>
              The <strong>view mode</strong>, passed as <code>viewMode</code>.
              The viewer resets a view mode it holds itself when the reader
              becomes wide or narrow enough to switch layouts, which entering
              fullscreen can cause. This one keeps the choice, and lasts until
              the page is reloaded.
            </li>
            <li>
              The <strong>fullscreen state</strong>, read back from the document
              because the reader can also leave with <kbd>Esc</kbd>. The button
              is left out where the browser does not support fullscreen, and
              everything else works the same. A refused change is reported in an
              alert, as in the{" "}
              <DemoLink className="underline" href="/recipes/fullscreen">
                Fullscreen
              </DemoLink>{" "}
              recipe.
            </li>
          </ul>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            The viewer owns the rest. It holds the reading direction, the page
            fit, and the zoom scale, which returns to 100% when the page turns.
            It also tracks which images failed, and{" "}
            <code>usePageLoadState</code> gives the page template the error and
            the <code>retry</code> function. To hold the other settings in the
            application as well, follow the{" "}
            <DemoLink className="underline" href="/recipes/settings">
              Settings
            </DemoLink>{" "}
            recipe.
          </p>
        </section>
        <SourceCodePanel name={source.path}>{source.code}</SourceCodePanel>
      </div>
    </main>
  );
};

export default CompleteReaderPage;
