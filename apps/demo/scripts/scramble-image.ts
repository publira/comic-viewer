import sharp from "sharp";
import type { Sharp } from "sharp";

import {
  CELL_SIZE,
  getTileCells,
  getTileGrid,
  TILE_BLEED,
  TILE_SIZE,
} from "../app/_components/scrambled-tiles.ts";
import type { ScrambledPage } from "../app/_components/scrambled-tiles.ts";

/**
 * Cuts a page into tiles and lays them out in the shuffled order its seed
 * gives, each with the strip of artwork that surrounds it on the page.
 *
 * @param input - The readable page, as a path or an encoded image.
 * @param page - The size the page must have, and the seed that shuffles it.
 * @returns The atlas, for the caller to encode.
 */
export const scrambleImage = async (
  input: Buffer | string,
  page: Pick<ScrambledPage, "height" | "seed" | "width">
): Promise<Sharp> => {
  const { height, width } = await sharp(input).metadata();

  if (width !== page.width || height !== page.height) {
    throw new Error(
      `Expected a page of ${page.width}x${page.height}, got ${width}x${height}.`
    );
  }

  const { atlasHeight, atlasWidth, columns, rows } = getTileGrid(page);

  // Repeating the outermost pixels fills the bleed at the edges of the page,
  // and the rest of the cells of a last column or row that is cut short.
  const { data, info } = await sharp(input)
    .extend({
      bottom: rows * TILE_SIZE - page.height + TILE_BLEED,
      extendWith: "copy",
      left: TILE_BLEED,
      right: columns * TILE_SIZE - page.width + TILE_BLEED,
      top: TILE_BLEED,
    })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const tiles = await Promise.all(
    getTileCells(page.seed, columns * rows).map(async (cell, tile) => ({
      input: await sharp(data, { raw: info })
        .extract({
          height: CELL_SIZE,
          left: (tile % columns) * TILE_SIZE,
          top: Math.floor(tile / columns) * TILE_SIZE,
          width: CELL_SIZE,
        })
        .png()
        .toBuffer(),
      left: (cell % columns) * CELL_SIZE,
      top: Math.floor(cell / columns) * CELL_SIZE,
    }))
  );

  return sharp({
    create: {
      background: "#000000",
      channels: 3,
      height: atlasHeight,
      width: atlasWidth,
    },
  })
    .composite(tiles)
    .removeAlpha();
};

/** Encodes an atlas as the JPEG the demos serve. */
export const encodeAtlas = (atlas: Sharp, quality = 90): Promise<Buffer> =>
  // JPEG compresses blocks of 8 pixels, or of 16 where it halves the colour
  // resolution. The cells are a multiple of 8, so keeping the full colour
  // resolution keeps two tiles from sharing a block and staining each other.
  atlas.jpeg({ chromaSubsampling: "4:4:4", mozjpeg: true, quality }).toBuffer();
