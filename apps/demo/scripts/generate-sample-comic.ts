import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import sharp from "sharp";

import {
  encryptedSampleComicPages,
  getSampleComicRendition,
  sampleComicPages,
  sampleComicWidths,
  spreadPageSampleComicPages,
} from "../app/_components/sample-comic-pages.ts";
import { scrambledSampleComicPages } from "../app/_components/scrambled-pages.ts";
import { encryptPage } from "./encrypt-page.ts";
import { drawSampleComic, drawSampleComicSpread } from "./sample-comic.ts";
import { encodeAtlas, scrambleImage } from "./scramble-image.ts";

const appsDirectory = path.resolve(import.meta.dirname, "../..");

/** Enough for flat colours and thin outlines at twice the size of a page. */
const JPEG_QUALITY = 75;

/** Both demos serve the same files and hold the same placeholders. */
const applications = ["demo", "demo-tw"].map((directory) =>
  path.join(appsDirectory, directory)
);

const write = async (file: string, content: Buffer | string) => {
  await Promise.all(
    applications.map(async (application) => {
      const destination = path.join(application, file);
      await mkdir(path.dirname(destination), { recursive: true });
      await writeFile(destination, content);
    })
  );
};

/** Writes a file at the path the demos serve it from. */
const publish = (src: string, content: Buffer | string) =>
  write(path.join("public", src), content);

/** Names the width of a rendition on the page, so that it is told by sight. */
const drawWidthLabel = (width: number) =>
  Buffer.from(
    [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${width * 1.25}" viewBox="0 0 800 1000">`,
      `<rect x="340" y="4" width="120" height="36" rx="18" fill="#1b2333"/>`,
      `<text x="400" y="30" fill="#fffdf6" font-family="sans-serif" font-size="24" font-weight="700" text-anchor="middle">${width}w</text>`,
      "</svg>",
    ].join("\n")
  );

const drawPlaceholder = async (drawing: string, width: number) => {
  const image = await sharp(Buffer.from(drawing))
    .resize({ width })
    .jpeg({ mozjpeg: true, quality: 40 })
    .toBuffer();

  return `data:image/jpeg;base64,${image.toString("base64")}`;
};

const drawings = drawSampleComic();
const spreadDrawing = drawSampleComicSpread();

const placeholders = await Promise.all(
  drawings.map((drawing) => drawPlaceholder(drawing, 32))
);

const spreadPlaceholder = await drawPlaceholder(spreadDrawing, 64);

await write(
  "app/_components/sample-comic-placeholders.ts",
  `// Written by \`scripts/generate-sample-comic.ts\` of the standard demo.

/** A small, blurred image of each page to show while the page loads. */
export const sampleComicPlaceholders = [
${placeholders.map((placeholder) => `  "${placeholder}",`).join("\n")}
] as const;

export const sampleComicSpreadPlaceholder =
  "${spreadPlaceholder}";
`
);

const spread = spreadPageSampleComicPages.find(
  (page) => page.layout === "spread"
);

if (spread === undefined) {
  throw new Error("The sample comic has no page that is a whole spread.");
}

await publish(spread.src, spreadDrawing);

/** Publishes a page in every form the examples load it in. */
const publishPage = async (drawing: string, index: number) => {
  // The text is drawn with a font of the machine that runs the script.
  const image = await sharp(Buffer.from(drawing)).png().toBuffer();

  const publishEncryptedPage = async () => {
    const jpeg = await sharp(image)
      .jpeg({ mozjpeg: true, quality: JPEG_QUALITY })
      .toBuffer();

    await publish(encryptedSampleComicPages[index].src, encryptPage(jpeg));
  };

  const publishAtlas = async () => {
    const page = scrambledSampleComicPages[index];
    const atlas = await scrambleImage(image, page);

    await publish(page.src, await encodeAtlas(atlas, JPEG_QUALITY));
  };

  const publishRendition = async (width: number) => {
    const rendition = await sharp(image)
      .resize({ width })
      .composite([{ input: drawWidthLabel(width) }])
      .jpeg({ mozjpeg: true, quality: JPEG_QUALITY })
      .toBuffer();

    await publish(getSampleComicRendition(index + 1, width), rendition);
  };

  await Promise.all([
    publish(sampleComicPages[index].src, drawing),
    publishEncryptedPage(),
    publishAtlas(),
    ...sampleComicWidths.map(publishRendition),
  ]);
};

await Promise.all(drawings.map(publishPage));
