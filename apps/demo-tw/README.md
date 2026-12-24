# Comic Viewer Tailwind CSS Demo

This maintained demo application is a styling reference for using `@publira/comic-viewer` with Tailwind CSS. It intentionally does not import `@publira/comic-viewer/default.css`.

The reader composes the public `ViewportTrack`, `ViewportPageSet`, `ViewportPageSlot`, `ViewportPage`, `ViewportPendingPage`, and `PageCanvas` primitives so that its page rail, responsive spreads, page-fit modes, and reader controls are styled with Tailwind utilities rather than implementation selectors.

It is deployed at [demo-tw.comic-viewer.publira.dev](https://demo-tw.comic-viewer.publira.dev/). The [standard demo](https://demo.comic-viewer.publira.dev/) shows the same viewer with the bundled stylesheet instead.

## Sample code

Every page prints the files its demo is made of, read from this app's own source: the reader of the demo first, then the shared `app/_components/reader.tsx` the parts come from. Nothing is transcribed into a snippet by hand, so what a page shows is what it runs, and no demo has to be read against another one. The "Copy code" button above each file copies that same text.

## Routes

The demos are grouped by what each page teaches, and both applications expose the same set:

| Path | Holds |
| --- | --- |
| `/` | The entry point: placeholder-to-full-image loading. |
| `/features/...` | Capabilities the library provides directly: `spreads`, `spread-page`, `slots`, `ltr`, `controls`, `zoom`. `sample-comic` shows them on [a short comic](../demo/README.md#sample-comic), for judging lettering, page edges, and the gutter. |
| `/recipes/...` | Integration patterns an application builds on top of the library: `fullscreen`, `progress`, `lazy`, `image-errors`, [`scrambled`](#scrambled-page-images), and `complete-reader`, which combines several of them. |
| `/plugins/...` | Page-pipeline plugins: `decrypted`, `watermark`. |

The flat paths these pages used to live at, such as `/spreads` or `/progress`, redirect to their grouped counterparts.

## Page sets

The **Page set** control in the header chooses the artwork the image examples show: the numbered pages, which are the default, or [the sample comic](../demo/README.md#sample-comic). The choice is separate from the example, and is kept in the `pages` URL parameter, such as `/features/zoom?pages=sample-comic`. The navigation, the links in the text, and the link to the counterpart demo carry it along. A URL without the parameter, or with an unknown name, shows the numbered pages.

An example whose pages belong to it, such as Text pages, disables the control and says why. Its `fixedPagesReason` in `app/_components/demo-routes.ts` is that explanation.

Each set is an entry in `app/_components/page-sets.ts`, of which both demos hold a copy. The README of the standard demo describes [how to add another comic](../demo/README.md#page-sets).

## Reader width

`/features/spread-page` and `/recipes/settings` have a **Reader width** control above the reader. It narrows the container of the reader independently of the window, and shows the resulting width and view mode. The viewer switches between single pages and spreads by itself. The control is `app/_components/resizable-reader.tsx`, which belongs to the demo page and is not part of the sample code.

## Scrambled page images

`/recipes/scrambled` displays pages whose images reach the browser as shuffled tiles, and puts them back together without a canvas. It is built from the public API alone.

The images are prepared outside the browser by the `scramble-pages` and `generate-sample-comic` scripts of the standard demo, whose README describes [how to prepare them](../demo/README.md#prepare-the-images). The pages, their seeds, and the tile geometry the script reads are copied from that demo into `app/_components/scrambled-pages.ts` and `app/_components/scrambled-tiles.ts`, so change both copies together.

### Draw the tiles

The page type extends `PageMetadata` with the atlas and the seed, and `renderPage` draws each page inside `ViewportPage` as an `svg` element whose `viewBox` has the size of the page. Every tile is a nested `svg` that shows its own part of the atlas:

- `getTilePlacements` in `app/_components/scrambled-tiles.ts` undoes the shuffle and gives every tile its place on the page and its part of the atlas, in whole pixels. The browser scales all the tiles together, so they stay aligned through a resize, a change of spread, and a zoom. Tiles sized one by one, such as elements with a CSS background, are each rounded to the device pixels, and the artwork steps where two of them meet. Each tile reaches 2 pixels over its neighbours, where both show the same artwork, so nothing shines through at a fractional size. The outermost tiles reach past the page in the same way, and the page clips them.
- `useScrambledImages` in `app/_components/use-scrambled-images.ts` loads the atlases, because the viewer loads nothing for a page drawn through `renderPage`. A page reports `aria-busy` until its atlas is there, and offers to try again when it fails.
- The outer `svg` is an image to assistive technology, named by the `title` of the page.

### Limitations

This deters casual extraction. It is not DRM or a security boundary:

- No canvas, Blob, or image URL ever holds the readable page, so the developer tools have none to show or export. A screenshot still captures it.
- The atlas, the seed, and the position of every tile are in the browser, where a script can put the page back together. The strips of artwork the tiles share with their neighbours make the puzzle easier to solve without the seed too.
- A page is made of dozens of elements instead of one. Larger tiles take fewer elements and hide less.

## Run locally

From the repository root:

```bash
pnpm --filter @publira/comic-viewer-tailwind-demo dev
```

Open [http://localhost:4000](http://localhost:4000). The standard demo uses port 3000, so both apps can run together through `pnpm dev`.

## Verify

The browser E2E suite starts this app on port 4000 by default and runs the same reader and plugin coverage against it and the standard demo:

```bash
pnpm test:e2e
```
