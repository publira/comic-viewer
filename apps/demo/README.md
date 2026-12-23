# Comic Viewer Demo

Demo application for Comic Viewer, styled with the bundled `@publira/comic-viewer/default.css` stylesheet.

It is deployed at [demo.comic-viewer.publira.dev](https://demo.comic-viewer.publira.dev/). The [Tailwind CSS demo](https://demo-tw.comic-viewer.publira.dev/) shows the same viewer styled through utilities instead.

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

`/recipes/scrambled` displays pages whose images reach the browser as shuffled tiles, and puts them back together without a canvas. It is built from the public API alone, in two steps.

### Prepare the images

`apps/demo/scripts/scramble-pages.ts` runs outside the browser. For each page it cuts the readable image into tiles of 120 pixels, shuffles them with the seed of the page, and writes them into one atlas under `public/scrambled-pages/` of both demos:

```bash
pnpm --filter @publira/comic-viewer-demo scramble-pages
```

The pages and their seeds are listed in `app/_components/scrambled-pages.ts`, and the same seed always gives the same shuffle. Both demos hold a copy of that file and of `app/_components/scrambled-tiles.ts`, which the script reads from `apps/demo`, so change both copies and run the script again. For pages of your own, draw a random seed for each, and publish the atlas without the readable image. This demo is the exception: its readable pages are the samples `/basic-pages/` serves to the other demos.

A page need not divide evenly: the last column and row are cut short, and every tile still takes a whole cell of the atlas. A cell also carries 8 pixels of the artwork around its tile, because a browser blends neighbouring pixels while it scales an image, and would otherwise draw a line of an unrelated tile along each edge.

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

## Setup

```bash
pnpm install
```

## Run the development server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) to view the demo.

## Build

```bash
pnpm build
```

## Start in production mode

```bash
pnpm start
```
