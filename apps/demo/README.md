# Comic Viewer Demo

Demo application for Comic Viewer, styled with the bundled `@publira/comic-viewer/default.css` stylesheet.

It is deployed at [demo.comic-viewer.publira.dev](https://demo.comic-viewer.publira.dev/). The [Tailwind CSS demo](https://demo-tw.comic-viewer.publira.dev/) shows the same viewer styled through utilities instead.

## Routes

The demos are grouped by what each page teaches, and both applications expose the same set:

| Path | Holds |
| --- | --- |
| `/` | The entry point: placeholder-to-full-image loading. |
| `/features/...` | Capabilities the library provides directly: `spreads`, `spread-page`, `slots`, `ltr`, `controls`, `zoom`. |
| `/recipes/...` | Integration patterns an application builds on top of the library: `fullscreen`, `progress`, `lazy`, `image-errors`, [`scrambled`](#scrambled-page-images), and `complete-reader`, which combines several of them. |
| `/plugins/...` | Page-pipeline plugins: `decrypted`, `watermark`. |

The flat paths these pages used to live at, such as `/spreads` or `/progress`, redirect to their grouped counterparts. `/features/sample-comic` redirects to `/?pages=sample-comic`.

## Page sets

The **Page set** control in the header chooses the artwork the image examples show: the numbered pages, which are the default, or [the sample comic](#sample-comic). The choice is separate from the example, and is kept in the `pages` URL parameter, such as `/features/zoom?pages=sample-comic`. The navigation, the links in the text, and the link to the counterpart demo carry it along. A URL without the parameter, or with an unknown name, shows the numbered pages.

An example whose pages belong to it, such as Text pages, disables the control and says why. Its `fixedPagesReason` in `app/_components/demo-routes.ts` is that explanation.

Each set is an entry in `app/_components/page-sets.ts`, of which both demos hold a copy. To add another comic:

1. Prepare its images in every form the examples load: readable, encrypted, in several widths, as shuffled tiles, and with one landscape page. `scripts/generate-sample-comic.ts` does so for the sample comic.
2. Add an entry to `pageSets` with those page lists, its reading direction, the points to check in it, where its spreads start, the length of its chapters, and a `documentIdSuffix` of its own, which keeps its saved reading positions apart.

No example has to change: `PageSetReader` hands the lists of the chosen set to the reader of the example.

## Reader width

`/features/spread-page` and `/recipes/settings` have a **Reader width** control above the reader. It narrows the container of the reader independently of the window, and shows the resulting width and view mode. The viewer switches between single pages and spreads by itself. The control is `app/_components/resizable-reader.tsx`, which belongs to the demo page and is not part of the sample code.

## Sample comic

"The Long String" is a six-page comic for judging lettering, page edges, and the gutter, drawn by `scripts/sample-comic.ts`. `/?pages=sample-comic` lists what to look at in it. The script puts each page together from a few shapes and text, with no image or font file, and writes it as an SVG under `public/sample-comic/` of both demos. From those drawings it also makes the encrypted files, the atlases of shuffled tiles, the widths for `srcset`, and the placeholders that the other examples need to show the comic:

```bash
pnpm --filter @publira/comic-viewer-demo generate-sample-comic
```

Change the script rather than the SVG files, and run it again. A unit test fails while the two differ. The JPEG files are lettered with a font of the machine that runs the script, so running it elsewhere can change them without a change of the drawings. Pages 3 and 4 are the halves of one drawing, so the artwork meets exactly at the gutter.

The story and the drawings were made for this repository, contain no third-party material, and are covered by its [license](../../LICENSE).

## Scrambled page images

`/recipes/scrambled` displays pages whose images reach the browser as shuffled tiles, and puts them back together without a canvas. It is built from the public API alone, in two steps.

### Prepare the images

`apps/demo/scripts/scramble-pages.ts` runs outside the browser. For each page it cuts the readable image into tiles of 120 pixels, shuffles them with the seed of the page, and writes them into one atlas under `public/scrambled-pages/` of both demos:

```bash
pnpm --filter @publira/comic-viewer-demo scramble-pages
```

The pages and their seeds are listed in `app/_components/scrambled-pages.ts`, and the same seed always gives the same shuffle. Both demos hold a copy of that file and of `app/_components/scrambled-tiles.ts`, which the script reads from `apps/demo`, so change both copies and run the script again. For pages of your own, draw a random seed for each, and publish the atlas without the readable image. This demo is the exception: its readable pages are the samples the other demos show. The atlases of the sample comic come from [its own script](#sample-comic).

A page need not divide evenly: the last column and row are cut short, and every tile still takes a whole cell of the atlas. A cell also carries 8 pixels of the artwork around its tile, because a browser blends neighbouring pixels while it scales an image, and would otherwise draw a line of an unrelated tile along each edge.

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
