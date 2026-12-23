import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { scrambledSamplePages } from "../app/_components/scrambled-pages.ts";
import { scrambleImage } from "./scramble-image.ts";

const appsDirectory = path.resolve(import.meta.dirname, "../..");
const sourceDirectory = path.join(appsDirectory, "demo/public/basic-pages");

/** Both demos serve the same atlases, each from its own public directory. */
const publicDirectories = ["demo/public", "demo-tw/public"].map((directory) =>
  path.join(appsDirectory, directory)
);

await Promise.all(
  scrambledSamplePages.map(async (page) => {
    const source = path.join(sourceDirectory, path.basename(page.src));
    const atlas = await scrambleImage(source, page);

    // JPEG compresses blocks of 8 pixels, or of 16 where it halves the colour
    // resolution. The cells are a multiple of 8, so keeping the full colour
    // resolution keeps two tiles from sharing a block and staining each other.
    const image = await atlas
      .jpeg({ chromaSubsampling: "4:4:4", mozjpeg: true, quality: 90 })
      .toBuffer();

    await Promise.all(
      publicDirectories.map(async (directory) => {
        const destination = path.join(directory, page.src);
        await mkdir(path.dirname(destination), { recursive: true });
        await writeFile(destination, image);
      })
    );
  })
);
