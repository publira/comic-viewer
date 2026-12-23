import { mkdir } from "node:fs/promises";
import path from "node:path";

import sharp from "sharp";

import { sampleComicPages } from "../app/_components/sample-comic-pages.ts";

const appsDirectory = path.resolve(import.meta.dirname, "../..");
const sourceDirectory = path.join(appsDirectory, "demo/artwork/sample-comic");

/** Both demos serve the same pages, each from its own public directory. */
const publicDirectories = ["demo/public", "demo-tw/public"].map((directory) =>
  path.join(appsDirectory, directory)
);

await Promise.all(
  sampleComicPages.map(async (page) => {
    const name = path.basename(page.src, ".webp");

    // The artwork is 800 units wide at 72 dpi, so 144 dpi draws it at 1600
    // pixels. Lossless output keeps artifacts away from the thin lines.
    const image = sharp(path.join(sourceDirectory, `${name}.svg`), {
      density: 144,
    }).webp({ effort: 6, lossless: true });

    await Promise.all(
      publicDirectories.map(async (directory) => {
        const destination = path.join(directory, page.src);
        await mkdir(path.dirname(destination), { recursive: true });
        await image.clone().toFile(destination);
      })
    );
  })
);
