import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { sampleComicPages } from "../app/_components/sample-comic-pages.ts";
import { drawSampleComic } from "./sample-comic.ts";

const appsDirectory = path.resolve(import.meta.dirname, "../..");
const drawings = drawSampleComic();

// Both demos serve the same pages, each from its own public directory.
const files = ["demo/public", "demo-tw/public"].flatMap((directory) =>
  sampleComicPages.map((page, index) => ({
    destination: path.join(appsDirectory, directory, page.src),
    drawing: drawings[index],
  }))
);

await Promise.all(
  files.map(async ({ destination, drawing }) => {
    await mkdir(path.dirname(destination), { recursive: true });
    await writeFile(destination, drawing);
  })
);
