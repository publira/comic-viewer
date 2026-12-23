# Comic Viewer Tailwind CSS Demo

This maintained demo application is a styling reference for using `@publira/comic-viewer` with Tailwind CSS. It intentionally does not import `@publira/comic-viewer/default.css`.

The reader composes the public `ViewportTrack`, `ViewportPageSet`, `ViewportPageSlot`, `ViewportPage`, `ViewportPendingPage`, and `PageCanvas` primitives so that its page rail, responsive spreads, page-fit modes, and reader controls are styled with Tailwind utilities rather than implementation selectors.

It is deployed at [demo-tw.comic-viewer.publira.dev](https://demo-tw.comic-viewer.publira.dev/). The [standard demo](https://demo.comic-viewer.publira.dev/) shows the same viewer with the bundled stylesheet instead.

## Sample code

Every page prints the files its demo is made of, read from this app's own source: the reader of the demo first, then the shared `app/_components/reader.tsx` the parts come from. Nothing is transcribed into a snippet by hand, so what a page shows is what it runs, and no demo has to be read against another one.

## Routes

The demos are grouped by what each page teaches, and both applications expose the same set:

| Path | Holds |
| --- | --- |
| `/` | The entry point: placeholder-to-full-image loading. |
| `/features/...` | Capabilities the library provides directly: `spreads`, `spread-page`, `slots`, `ltr`, `controls`, `zoom`. |
| `/recipes/...` | Integration patterns an application builds on top of the library: `fullscreen`, `progress`, `lazy`, [`scrambled`](#scrambled-page-images). |
| `/plugins/...` | Page-pipeline plugins: `decrypted`, `watermark`. |

The flat paths these pages used to live at, such as `/spreads` or `/progress`, redirect to their grouped counterparts.

## Scrambled page images

`/recipes/scrambled` displays pages whose images reach the browser as shuffled tiles, and puts them back together without a canvas. It is built from the public API alone.

The images are prepared outside the browser by the `scramble-pages` script of the standard demo, whose README describes [how to prepare them](../demo/README.md#prepare-the-images). The pages, their seeds, and the tile geometry the script reads are copied from that demo into `app/_components/scrambled-pages.ts` and `app/_components/scrambled-tiles.ts`, so change both copies together.

### Draw the tiles

The page type extends `PageMetadata` with the atlas and the seed, and `renderPage` draws each page inside `ViewportPage` as one absolutely positioned element per tile, with the atlas as its CSS background:

- `getTileStyles` in `app/_components/scrambled-tiles.ts` undoes the shuffle and gives every tile its place on the page and its part of the atlas. All lengths are percentages, so the tiles follow the page through a resize, a change of spread, and a zoom. Each tile reaches 2 pixels over its neighbours, where both show the same artwork, so no gap opens at a fractional size.
- `useScrambledImages` in `app/_components/use-scrambled-images.ts` loads the atlases, because the viewer loads nothing for a page drawn through `renderPage`. A page reports `aria-busy` until its atlas is there, and offers to try again when it fails.
- The element around the tiles is an image to assistive technology, named by the `title` of the page.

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
