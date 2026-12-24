import { readDemoSource } from "#components/demo-source";
import { PageSetReader } from "#components/page-set-reader";
import { SourceCodePanel } from "#components/source-code-panel";

import { ScrambledReader } from "./_components/scrambled-reader";

const ScrambledPage = async () => {
  const source = await readDemoSource(
    "recipes/scrambled/_components/scrambled-reader.tsx"
  );

  return (
    <main className="min-h-screen bg-slate-100 px-5 py-10 text-slate-950 sm:px-8 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <section
          aria-label="Comic reader"
          className="aspect-[4/5] min-h-96 w-full overflow-hidden rounded-xl md:aspect-[8/5]"
        >
          <PageSetReader list="scrambled" reader={ScrambledReader} />
        </section>
        <section className="rounded-xl border border-slate-300 bg-white p-5 text-sm leading-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <h2 className="font-semibold">Scrambled page images</h2>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            The image of each page is an atlas of tiles, shuffled before it was
            published. <code>renderPage</code> draws a page as one SVG element
            per tile, each showing its own part of the atlas, and the seed the
            page carries tells where every tile goes. The readable page exists
            only as the browser composites those elements: no canvas, no Blob,
            and no image URL ever holds it, so there is none to open or export
            from the developer tools.
          </p>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            The tiles are placed in the pixels of the page and scaled together,
            so they stay aligned through a resize, a change of spread, and a
            zoom. Each one reaches slightly over its neighbours, and the atlas
            keeps a strip of the surrounding artwork around it, so no seam shows
            where a tile edge falls between two pixels. The viewer loads nothing
            for pages drawn this way, so the reader loads each atlas itself and
            offers to try again when one fails.
          </p>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            This deters casual extraction and is not a security boundary. A
            screenshot captures the page as it does any other, and the tiles,
            the atlas, and the seed are all in the browser, where a script can
            put them back together. The <code>scramble-pages</code> script of
            the standard demo prepares the atlases.
          </p>
        </section>
        <SourceCodePanel name={source.path}>{source.code}</SourceCodePanel>
      </div>
    </main>
  );
};

export default ScrambledPage;
