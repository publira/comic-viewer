import { PageSetReader } from "#components/page-set-reader";
import { SourceCodePanel } from "#components/source-code-panel";

import { ScrambledComicViewer } from "./_components/scrambled-comic-viewer";

import styles from "./page.module.css";

const sourceCode = `import * as ComicViewer from "@publira/comic-viewer";
import type { PageMetadata } from "@publira/comic-viewer";

// src names an atlas of shuffled tiles, and seed undoes the shuffle.
interface ScrambledPage extends PageMetadata {
  height: number;
  seed: number;
  src: string;
  width: number;
}

// The viewBox gives the svg the size of the page, so every tile has a place in
// whole page pixels and all of them are scaled together. Each one is a nested
// svg that shows its own part of the atlas.
const ScrambledPageView = ({ page }: { page: ScrambledPage }) => {
  const { atlasHeight, atlasWidth } = getTileGrid(page);

  return (
    <ComicViewer.ViewportPage className="page-frame">
      <svg
        aria-label={page.title}
        className="page"
        role="img"
        viewBox={\`0 0 \${page.width} \${page.height}\`}
      >
        {getTilePlacements(page).map((tile) => (
          <svg
            height={tile.height}
            key={\`\${tile.left}-\${tile.top}\`}
            viewBox={\`\${tile.atlasLeft} \${tile.atlasTop} \${tile.width} \${tile.height}\`}
            width={tile.width}
            x={tile.left}
            y={tile.top}
          >
            <image height={atlasHeight} href={page.src} width={atlasWidth} />
          </svg>
        ))}
      </svg>
    </ComicViewer.ViewportPage>
  );
};

export const Reader = ({ pages }: { pages: ScrambledPage[] }) => (
  <ComicViewer.Root pages={pages}>
    <ComicViewer.Viewport
      renderPage={(page: ScrambledPage) => <ScrambledPageView page={page} />}
    />
    <ComicViewer.Toolbar />
    <ComicViewer.PageNavigation />
  </ComicViewer.Root>
);`;

const ScrambledPage = () => (
  <main className={styles.main}>
    <div className={styles.container}>
      <PageSetReader list="scrambled" reader={ScrambledComicViewer} />
      <section className={styles.description}>
        <h2>Scrambled page images</h2>
        <p>
          The image of each page is an atlas of tiles, shuffled before it was
          published. <code>renderPage</code> draws a page as one SVG element per
          tile, each showing its own part of the atlas, and the seed the page
          carries tells where every tile goes. The readable page exists only as
          the browser composites those elements: no canvas, no Blob, and no
          image URL ever holds it, so there is none to open or export from the
          developer tools.
        </p>
        <p>
          The tiles are placed in the pixels of the page and scaled together, so
          they stay aligned through a resize, a change of spread, and a zoom.
          Each one reaches slightly over its neighbours, and the atlas keeps a
          strip of the surrounding artwork around it, so no seam shows where a
          tile edge falls between two pixels. The viewer loads nothing for pages
          drawn this way, so the reader loads each atlas itself and offers to
          try again when one fails.
        </p>
        <p>
          This deters casual extraction and is not a security boundary. A
          screenshot captures the page as it does any other, and the tiles, the
          atlas, and the seed are all in the browser, where a script can put
          them back together. The <code>scramble-pages</code> script of this
          demo prepares the atlases.
        </p>
      </section>
      <SourceCodePanel code={sourceCode} />
    </div>
  </main>
);

export default ScrambledPage;
