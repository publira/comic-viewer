import sharp from "sharp";
import { describe, expect, it } from "vitest";

import {
  getTileCells,
  getTileGrid,
  getTilePlacements,
  TILE_OVERLAP,
  TILE_SIZE,
} from "../app/_components/scrambled-tiles.ts";
import { scrambleImage } from "./scramble-image.ts";

const seed = 1_207_959_301;

const inOrder = (count: number) =>
  Array.from({ length: count }, (_, index) => index);

/** Draws a page on which every pixel differs from the ones around it. */
const createPage = async (width: number, height: number) => {
  const pixels = Buffer.alloc(width * height * 3);

  for (let pixel = 0; pixel < width * height; pixel += 1) {
    pixels.writeUIntBE((pixel * 7919) % 0xff_ff_ff, pixel * 3, 3);
  }

  return await sharp(pixels, { raw: { channels: 3, height, width } })
    .png()
    .toBuffer();
};

describe(getTileCells, () => {
  it("gives the same shuffle for the same seed", () => {
    // Spelled out, because a changed generator would leave every atlas
    // published before the change unreadable.
    expect(getTileCells(seed, 12)).toStrictEqual([
      4, 2, 8, 11, 6, 3, 10, 1, 0, 7, 9, 5,
    ]);
  });

  it("gives another shuffle for another seed", () => {
    expect(getTileCells(seed, 63)).not.toStrictEqual(
      getTileCells(seed + 1, 63)
    );
  });

  it("puts every tile into a cell of its own", () => {
    const cells = getTileCells(seed, 63);

    expect(cells).not.toStrictEqual(inOrder(63));
    expect(cells).toHaveLength(63);
    expect(new Set(cells)).toStrictEqual(new Set(inOrder(63)));
  });

  it.each([0, -1, 1.5, 2_147_483_647, Number.NaN])(
    "rejects %s as a seed",
    (invalidSeed) => {
      expect(() => getTileCells(invalidSeed, 4)).toThrow(RangeError);
    }
  );
});

describe(getTilePlacements, () => {
  it.each([
    { height: 1000, name: "cut short on both sides", width: 800 },
    { height: 360, name: "divided evenly", width: 240 },
    { height: 361, name: "one pixel over", width: 241 },
    { height: 70, name: "smaller than a tile", width: 50 },
  ])("covers a page $name and the overlap around it", ({ height, width }) => {
    const placements = getTilePlacements({ height, seed, width });
    const framedWidth = width + TILE_OVERLAP * 2;
    const framedHeight = height + TILE_OVERLAP * 2;
    const covered = new Uint8Array(framedWidth * framedHeight);

    for (const tile of placements) {
      const left = tile.left + TILE_OVERLAP;
      const top = tile.top + TILE_OVERLAP;

      expect(left).toBeGreaterThanOrEqual(0);
      expect(top).toBeGreaterThanOrEqual(0);
      expect(left + tile.width).toBeLessThanOrEqual(framedWidth);
      expect(top + tile.height).toBeLessThanOrEqual(framedHeight);

      for (let row = top; row < top + tile.height; row += 1) {
        const start = row * framedWidth + left;
        covered.fill(1, start, start + tile.width);
      }
    }

    expect(placements).toHaveLength(
      Math.ceil(width / TILE_SIZE) * Math.ceil(height / TILE_SIZE)
    );
    expect(covered).not.toContain(0);
  });

  it("laps each tile over the next one", () => {
    const [first, second] = getTilePlacements({
      seed,
      height: 1000,
      width: 800,
    });

    expect(first.left + first.width).toBeGreaterThan(second.left);
  });
});

describe(scrambleImage, () => {
  it.each([
    { height: 360, width: 240 },
    { height: 257, width: 333 },
    { height: 70, width: 50 },
  ])(
    "gives back a $width by $height page through its placements",
    async ({ height, width }) => {
      const page = { height, seed, width };
      const image = await createPage(width, height);

      // The tiles at the edges go on past the page with its outermost pixels.
      const { data: expected, info } = await sharp(image)
        .extend({
          bottom: TILE_OVERLAP,
          extendWith: "copy",
          left: TILE_OVERLAP,
          right: TILE_OVERLAP,
          top: TILE_OVERLAP,
        })
        .raw()
        .toBuffer({ resolveWithObject: true });

      const atlasImage = await scrambleImage(image, page);
      const atlas = await atlasImage.raw().toBuffer();
      const { atlasWidth } = getTileGrid(page);
      const restored = Buffer.alloc(expected.length);

      for (const tile of getTilePlacements(page)) {
        const left = tile.left + TILE_OVERLAP;
        const top = tile.top + TILE_OVERLAP;

        for (let row = 0; row < tile.height; row += 1) {
          const start =
            ((tile.atlasTop + row) * atlasWidth + tile.atlasLeft) * 3;

          atlas.copy(
            restored,
            ((top + row) * info.width + left) * 3,
            start,
            start + tile.width * 3
          );
        }
      }

      expect(restored.equals(expected)).toBeTruthy();
    }
  );

  it("rejects an image of another size than its page", async () => {
    const image = await createPage(50, 70);

    await expect(
      scrambleImage(image, { seed, height: 70, width: 60 })
    ).rejects.toThrow("Expected a page of 60x70, got 50x70.");
  });
});
