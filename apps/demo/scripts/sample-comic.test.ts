import { createDecipheriv } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

import {
  encryptedSampleComicPages,
  getSampleComicRendition,
  sampleComicPages,
  sampleComicWidths,
  spreadPageSampleComicPages,
} from "../app/_components/sample-comic-pages.ts";
import { scrambledSampleComicPages } from "../app/_components/scrambled-pages.ts";
import { encryptionKey, INITIALIZATION_VECTOR_LENGTH } from "./encrypt-page.ts";
import { drawSampleComic, drawSampleComicSpread } from "./sample-comic.ts";
import { scrambleImage } from "./scramble-image.ts";

const appsDirectory = path.resolve(import.meta.dirname, "../..");
const applications = ["demo", "demo-tw"];

const readServed = (application: string, src: string) =>
  readFile(path.join(appsDirectory, application, "public", src));

describe(drawSampleComic, () => {
  it.each(applications)("matches the pages %s serves", async (application) => {
    const served = await Promise.all(
      sampleComicPages.map(async (page) => {
        const file = await readServed(application, page.src);

        return file.toString("utf-8");
      })
    );

    expect(drawSampleComic()).toStrictEqual(served);
  });
});

describe(drawSampleComicSpread, () => {
  it.each(applications)("matches the spread %s serves", async (application) => {
    const spread = spreadPageSampleComicPages.find(
      (page) => page.layout === "spread"
    );

    const served = await readServed(application, spread?.src ?? "");

    expect(served.toString("utf-8")).toBe(drawSampleComicSpread());
  });
});

const AUTHENTICATION_TAG_LENGTH = 16;

/** Undoes `encryptPage`, the way the decrypting plugin of the demos does. */
const decryptPage = (encryptedPage: Buffer): Buffer => {
  const decipher = createDecipheriv(
    "aes-256-gcm",
    encryptionKey,
    encryptedPage.subarray(0, INITIALIZATION_VECTOR_LENGTH)
  );

  decipher.setAuthTag(encryptedPage.subarray(-AUTHENTICATION_TAG_LENGTH));

  return Buffer.concat([
    decipher.update(
      encryptedPage.subarray(
        INITIALIZATION_VECTOR_LENGTH,
        -AUTHENTICATION_TAG_LENGTH
      )
    ),
    decipher.final(),
  ]);
};

/** Shrinks an image until only its shapes and colours are left. */
const readThumbnail = (image: Buffer) =>
  sharp(image)
    .removeAlpha()
    .resize({ fit: "fill", height: 100, width: 80 })
    .raw()
    .toBuffer();

/** The mean difference of the channels of two images, out of 255. */
const compareThumbnails = async (first: Buffer, second: Buffer) => {
  const [firstPixels, secondPixels] = await Promise.all([
    readThumbnail(first),
    readThumbnail(second),
  ]);

  const total = firstPixels.reduce(
    (sum, value, index) => sum + Math.abs(value - secondPixels[index]),
    0
  );

  return total / firstPixels.length;
};

/**
 * The images are drawn with a font of the machine that made them, so they are
 * compared by their shapes. Two pages of the comic are more than 30 apart.
 */
const LARGEST_DIFFERENCE = 10;

describe("the images made from the sample comic", () => {
  it.each(applications)("show the pages in %s", async (application) => {
    const differences = await Promise.all(
      drawSampleComic().map(async (drawing, index) => {
        const page = await sharp(Buffer.from(drawing)).png().toBuffer();
        const scrambledPage = scrambledSampleComicPages[index];
        const atlas = await scrambleImage(page, scrambledPage);
        const expectedAtlas = await atlas.png().toBuffer();

        const [encrypted, scrambled, ...renditions] = await Promise.all(
          [
            encryptedSampleComicPages[index].src,
            scrambledPage.src,
            ...sampleComicWidths.map((width) =>
              getSampleComicRendition(index + 1, width)
            ),
          ].map((src) => readServed(application, src))
        );

        return await Promise.all([
          compareThumbnails(decryptPage(encrypted), page),
          compareThumbnails(scrambled, expectedAtlas),
          ...renditions.map((rendition) => compareThumbnails(rendition, page)),
        ]);
      })
    );

    expect(differences.flat()).toHaveLength(30);
    expect(Math.max(...differences.flat())).toBeLessThan(LARGEST_DIFFERENCE);
  });

  it.each(applications)(
    "have the widths %s names them by",
    async (application) => {
      const widths = await Promise.all(
        sampleComicWidths.map(async (width) => {
          const rendition = await readServed(
            application,
            getSampleComicRendition(1, width)
          );

          const metadata = await sharp(rendition).metadata();

          return metadata.width;
        })
      );

      expect(widths).toStrictEqual([...sampleComicWidths]);
    }
  );
});
