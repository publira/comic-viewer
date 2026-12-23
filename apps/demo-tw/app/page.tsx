import Link from "next/link";

import { readDemoSource } from "./_components/demo-source";
import { Reader } from "./_components/reader";
import { basicSamplePages } from "./_components/sample-pages";
import { SourceCodePanel } from "./_components/source-code-panel";

const Home = async () => {
  const source = await readDemoSource("_components/reader.tsx");

  return (
    <main className="min-h-screen bg-slate-100 px-5 py-10 text-slate-950 sm:px-8 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <section aria-labelledby="reader-guide">
          <h2 className="font-semibold" id="reader-guide">
            How to read this comic
          </h2>
          <dl className="mt-2 grid gap-x-6 gap-y-3 text-sm leading-6 md:grid-cols-3">
            <div>
              <dt className="font-semibold">Turn the page</dt>
              <dd className="text-slate-600 dark:text-slate-300">
                This comic reads from right to left. Click or tap the left edge
                for the next page and the right edge to go back. On a
                touchscreen, you can also drag the page to the right for the
                next one.
              </dd>
            </div>
            <div>
              <dt className="font-semibold">Show the controls</dt>
              <dd className="text-slate-600 dark:text-slate-300">
                Click or tap the center of the page to show the page buttons and
                the progress slider, and again to hide them.
              </dd>
            </div>
            <div>
              <dt className="font-semibold">Use the keyboard</dt>
              <dd className="text-slate-600 dark:text-slate-300">
                Press <kbd>Tab</kbd> until the reader is focused. The left arrow
                key turns to the next page and the right arrow key goes back.{" "}
                <kbd>Enter</kbd> or <kbd>Space</kbd> shows the controls.
              </dd>
            </div>
          </dl>
        </section>
        {/* The stacked guide would push the artwork off a phone screen. */}
        <section
          aria-label="Comic reader"
          className="aspect-[4/5] min-h-96 w-full overflow-hidden rounded-xl max-md:-order-1 md:aspect-[8/5]"
        >
          <Reader pages={basicSamplePages} />
        </section>
        <section className="rounded-xl border border-slate-300 bg-white p-5 text-sm leading-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <h2 className="font-semibold">Basic image loading</h2>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            Each page uses a normal image URL. This maintained styling reference
            composes the public viewer primitives with Tailwind utilities and
            deliberately does not import{" "}
            <code>@publira/comic-viewer/default.css</code>. Nothing here is
            decoration: the rail turns pages because of <code>w-[300%]</code>{" "}
            and the <code>translateX(…)</code> transforms, and the toolbar and
            the navigation hide through <code>aria-hidden:opacity-0</code>.
          </p>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            The whole reader is one component, and every other demo of this app
            is a component of its own carrying the same tree. Nothing is shared
            between them, so the file below is the whole of what this page runs,
            and the file on any other page is the whole of what that page runs.
          </p>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            The pages here are numbered so that their order is easy to follow.
            To judge lettering, page edges, and the gutter, open the{" "}
            <Link className="underline" href="/features/sample-comic">
              sample comic
            </Link>
            .
          </p>
        </section>
        <SourceCodePanel name={source.path}>{source.code}</SourceCodePanel>
      </div>
    </main>
  );
};

export default Home;
