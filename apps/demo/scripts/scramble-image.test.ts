import type { CSSProperties } from "react";
import sharp from "sharp";
import { describe, expect, it } from "vitest";

import {
  getTileCells,
  getTileGrid,
  getTilePlacements,
  getTileStyles,
  TILE_SIZE,
} from "../app/_components/scrambled-tiles.ts";
import { scrambleImage } from "./scramble-image.ts";

const seed = 1_207_959_301;

const inOrder = (count: number) =>
  Array.from({ length: count }, (_, index) => index);

/** Reads the two shares a background position or size is made of. */
const parseShares = (value: CSSProperties["backgroundSize"]) =>
  String(value)
    .split(" ")
    .map((part) => Number(part.replace("%", "")) / 100);

/** Draws a page on which every pixel differs from the ones around it. */
const createPage = async (width: number, height: number) => {
  const pixels = Buffer.alloc(width * height * 3);

  for (let pixel = 0; pixel < width * height; pixel += 1) {
    pixels.writeUIntBE((pixel * 7919) % 0xff_ff_ff, pixel * 3, 3);
  }

  const image = await sharp(pixels, { raw: { channels: 3, height, width } })
    .png()
    .toBuffer();

  return { image, pixels };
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
  ])("covers a page $name without leaving it", ({ height, width }) => {
    const placements = getTilePlacements({ height, seed, width });
    const covered = new Uint8Array(width * height);

    for (const tile of placements) {
      expect(tile.left).toBeGreaterThanOrEqual(0);
      expect(tile.top).toBeGreaterThanOrEqual(0);
      expect(tile.left + tile.width).toBeLessThanOrEqual(width);
      expect(tile.top + tile.height).toBeLessThanOrEqual(height);

      for (let row = tile.top; row < tile.top + tile.height; row += 1) {
        const start = row * width + tile.left;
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

describe(getTileStyles, () => {
  it("shows the part of the atlas its placement names", () => {
    const page = {
      seed,
      height: 1000,
      id: "page-1",
      src: "/page-1.jpg",
      title: "Page 1",
      width: 800,
    };

    const { atlasHeight, atlasWidth } = getTileGrid(page);
    const placements = getTilePlacements(page);

    for (const [tile, style] of getTileStyles(page).entries()) {
      const placement = placements[tile];
      const [scaleX, scaleY] = parseShares(style.backgroundSize);
      const [shareX, shareY] = parseShares(style.backgroundPosition);

      // At its natural size, the background is the atlas at its own size.
      expect(placement.width * scaleX).toBeCloseTo(atlasWidth);
      expect(placement.height * scaleY).toBeCloseTo(atlasHeight);
      expect(shareX * (atlasWidth - placement.width)).toBeCloseTo(
        placement.atlasLeft
      );
      expect(shareY * (atlasHeight - placement.height)).toBeCloseTo(
        placement.atlasTop
      );
    }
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
      const { image, pixels } = await createPage(width, height);

      const atlasImage = await scrambleImage(image, page);
      const atlas = await atlasImage.raw().toBuffer();
      const { atlasWidth } = getTileGrid(page);
      const restored = Buffer.alloc(pixels.length);

      for (const tile of getTilePlacements(page)) {
        for (let row = 0; row < tile.height; row += 1) {
          const start =
            ((tile.atlasTop + row) * atlasWidth + tile.atlasLeft) * 3;

          atlas.copy(
            restored,
            ((tile.top + row) * width + tile.left) * 3,
            start,
            start + tile.width * 3
          );
        }
      }

      expect(restored.equals(pixels)).toBeTruthy();
    }
  );

  it("rejects an image of another size than its page", async () => {
    const { image } = await createPage(50, 70);

    await expect(
      scrambleImage(image, { seed, height: 70, width: 60 })
    ).rejects.toThrow("Expected a page of 60x70, got 50x70.");
  });
});
