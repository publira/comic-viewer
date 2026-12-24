import { DemoLink } from "#components/demo-link";
import { readDemoSource } from "#components/demo-source";
import { PageSetReader } from "#components/page-set-reader";
import { SourceCodePanel } from "#components/source-code-panel";

import { ImageErrorsReader } from "./_components/image-errors-reader";

const ImageErrorsPage = async () => {
  const source = await readDemoSource(
    "recipes/image-errors/_components/image-errors-reader.tsx"
  );

  return (
    <main className="min-h-screen bg-slate-100 px-5 py-10 text-slate-950 sm:px-8 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <PageSetReader list="readable" reader={ImageErrorsReader} />
        <section className="rounded-xl border border-slate-300 bg-white p-5 text-sm leading-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <h2 className="font-semibold">Image load errors</h2>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            Two pages of this document have valid metadata and still fail. The
            image request of Page 2 is rejected, and Page 3 is answered with
            data that is not an image. Both answers are made up in the browser
            by a <code>customFetch</code>
            plugin hook, so the failures appear on every visit and need no
            server to be down.
          </p>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            The page template reads <code>usePageLoadState</code>. Once its{" "}
            <code>status</code> is <code>&quot;error&quot;</code>, the template
            covers that page with a message naming it and a button that calls{" "}
            <code>retry</code>. The
            <code>stage</code> of the <code>error</code> tells a failed request,{" "}
            <code>&quot;fetch&quot;</code>, from an image that could not be
            decoded, <code>&quot;decode&quot;</code>. The facing page stays
            readable, and pages turn as usual.
          </p>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            The viewer does not load a failed page again on its own.
            <code>onPageLoadError</code> is called once per failed attempt,
            which the count below the reader shows: it stays where it is until a
            retry fails as well. Clear the checkbox of a failure and retry its
            page, and the image is drawn in place, with the reading position
            unchanged.
          </p>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            A page already drawn keeps its image when its checkbox is turned
            back on. Move a few spreads away and return to have it loaded, and
            fail, again.
          </p>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            Metadata that fails before there is an image to request is a
            separate case, which the{" "}
            <DemoLink className="underline" href="/recipes/lazy">
              Lazy
            </DemoLink>{" "}
            recipe covers with
            <code>usePageResolveState</code>.
          </p>
        </section>
        <SourceCodePanel name={source.path}>{source.code}</SourceCodePanel>
      </div>
    </main>
  );
};

export default ImageErrorsPage;
