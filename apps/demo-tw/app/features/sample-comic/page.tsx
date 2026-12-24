import { readDemoSource } from "#components/demo-source";
import { sampleComicPages } from "#components/sample-comic-pages";
import { SourceCodePanel } from "#components/source-code-panel";

import { SampleComicReader } from "./_components/sample-comic-reader";

const SampleComicPage = async () => {
  const source = await readDemoSource(
    "features/sample-comic/_components/sample-comic-reader.tsx"
  );

  return (
    <main className="min-h-screen bg-slate-100 px-5 py-10 text-slate-950 sm:px-8 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <section
          aria-label="Comic reader"
          className="aspect-[4/5] min-h-96 w-full overflow-hidden rounded-xl md:aspect-[8/5]"
        >
          <SampleComicReader pages={sampleComicPages} />
        </section>
        <section className="rounded-xl border border-slate-300 bg-white p-5 text-sm leading-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <h2 className="font-semibold">Judge the reader by a real page</h2>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            Numbered pages show the order of the pages and little else. This
            six-page comic has what they lack, and it reads from left to right.
            Tap the page to reveal the controls, and look at the same page in
            single-page and double-page view, at each page fit, and zoomed in.
            To see it in the other examples, choose it as the page set there.
          </p>
          <ul className="mt-2 list-disc ps-5 text-slate-600 dark:text-slate-300">
            <li>
              Lettering: the dialogue should stay readable, and page 5 ends in a
              word set smaller and smaller.
            </li>
            <li>
              Page edges: the ink border on pages 2 and 5 runs along the very
              edge of the page, so a clipped edge loses its line. Page 2 also
              has lettering close to both sides.
            </li>
            <li>
              Gutter: pages 3 and 4 are one drawing cut in half. The kite
              string, the horizon, the moon, and the mast of the boat should
              cross the middle without a gap or a step.
            </li>
          </ul>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            The story and the drawings are original to this project and come
            under its Apache License 2.0. A script generates every page as an
            SVG, and the lettering uses a font of your device, so its shapes
            vary a little between devices.
          </p>
        </section>
        <SourceCodePanel name={source.path}>{source.code}</SourceCodePanel>
      </div>
    </main>
  );
};

export default SampleComicPage;
