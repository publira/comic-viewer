import type { PageMetadata } from "@publira/comic-viewer";
import type { CSSProperties } from "react";

/**
 * A page delivered as an atlas of shuffled tiles. `src` names the atlas, never
 * the readable page, and `seed` is the key that puts its tiles back.
 */
export interface ScrambledPage extends PageMetadata {
  height: number;
  /** An integer from 1 to 2147483646, drawn at random for each page. */
  seed: number;
  src: string;
  width: number;
}

type PageSize = Pick<ScrambledPage, "height" | "width">;

/** The side of a tile, in page pixels. The last column and row may be smaller. */
export const TILE_SIZE = 120;

/**
 * The strip of the surrounding artwork each atlas cell carries around its tile.
 * A browser blends neighbouring pixels while it scales an image, so without the
 * strip the edge of a tile would pick up the unrelated tile beside it.
 */
export const TILE_BLEED = 8;

/** The side of an atlas cell, which holds one tile and its bleed. */
export const CELL_SIZE = TILE_SIZE + TILE_BLEED * 2;

/**
 * How far a tile on screen reaches over each of its neighbours, in page pixels.
 * Both show the same artwork there, so the overlap is invisible, and no gap
 * opens where a tile edge falls between two device pixels.
 */
const TILE_OVERLAP = 2;

export interface TileGrid {
  atlasHeight: number;
  atlasWidth: number;
  columns: number;
  rows: number;
}

/** Divides a page into tiles, rounding up so partial ones at its edges count. */
export const getTileGrid = ({ height, width }: PageSize): TileGrid => {
  const columns = Math.ceil(width / TILE_SIZE);
  const rows = Math.ceil(height / TILE_SIZE);

  return {
    atlasHeight: rows * CELL_SIZE,
    atlasWidth: columns * CELL_SIZE,
    columns,
    rows,
  };
};

// The Lehmer generator of Park and Miller. Its products stay below 2 ** 53, so
// every JavaScript engine draws the same sequence from the same seed.
const LEHMER_MODULUS = 2_147_483_647;
const LEHMER_MULTIPLIER = 48_271;

/**
 * Shuffles the tiles of a page. Entry `n` of the result is the atlas cell that
 * holds tile `n`, both counted row by row. The same seed always gives the same
 * shuffle, which is what lets the renderer undo the one the atlas was made with.
 */
export const getTileCells = (seed: number, tileCount: number): number[] => {
  if (!Number.isInteger(seed) || seed < 1 || seed >= LEHMER_MODULUS) {
    throw new RangeError(
      `A tile seed must be an integer from 1 to ${LEHMER_MODULUS - 1}.`
    );
  }

  const cells = Array.from({ length: tileCount }, (_, index) => index);
  let state = seed;

  // Fisher-Yates, from the last tile down.
  for (let last = tileCount - 1; last > 0; last -= 1) {
    state = (state * LEHMER_MULTIPLIER) % LEHMER_MODULUS;
    const picked = Math.floor((state / LEHMER_MODULUS) * (last + 1));
    const cell = cells[last];
    cells[last] = cells[picked];
    cells[picked] = cell;
  }

  return cells;
};

/** Where one tile goes on the page, and where the atlas holds it, in pixels. */
export interface TilePlacement {
  atlasLeft: number;
  atlasTop: number;
  height: number;
  left: number;
  top: number;
  width: number;
}

/** Places every tile of a page, its overlap included, in page order. */
export const getTilePlacements = (
  page: PageSize & Pick<ScrambledPage, "seed">
): TilePlacement[] => {
  const { columns, rows } = getTileGrid(page);

  return getTileCells(page.seed, columns * rows).map((cell, tile) => {
    const tileLeft = (tile % columns) * TILE_SIZE;
    const tileTop = Math.floor(tile / columns) * TILE_SIZE;
    // The overlap stops at the edges of the page, so a tile never leaves it.
    const left = Math.max(0, tileLeft - TILE_OVERLAP);
    const top = Math.max(0, tileTop - TILE_OVERLAP);
    const right = Math.min(page.width, tileLeft + TILE_SIZE + TILE_OVERLAP);
    const bottom = Math.min(page.height, tileTop + TILE_SIZE + TILE_OVERLAP);

    return {
      left,
      top,
      atlasLeft: (cell % columns) * CELL_SIZE + TILE_BLEED + left - tileLeft,
      atlasTop:
        Math.floor(cell / columns) * CELL_SIZE + TILE_BLEED + top - tileTop,
      height: bottom - top,
      width: right - left,
    };
  });
};

const toPercentage = (part: number, whole: number): string =>
  `${(part / whole) * 100}%`;

/**
 * Turns the placements into styles for absolutely positioned elements. Every
 * length is a percentage, so the tiles follow whatever size the page takes.
 */
export const getTileStyles = (page: ScrambledPage): CSSProperties[] => {
  const { atlasHeight, atlasWidth } = getTileGrid(page);

  return getTilePlacements(page).map(
    ({ atlasLeft, atlasTop, height, left, top, width }) => ({
      backgroundImage: `url("${page.src}")`,
      // A percentage position lines up the same point of the image and of the
      // element, so it is a share of the room the element leaves in the atlas.
      backgroundPosition: `${toPercentage(atlasLeft, atlasWidth - width)} ${toPercentage(atlasTop, atlasHeight - height)}`,
      backgroundSize: `${toPercentage(atlasWidth, width)} ${toPercentage(atlasHeight, height)}`,
      height: toPercentage(height, page.height),
      left: toPercentage(left, page.width),
      top: toPercentage(top, page.height),
      width: toPercentage(width, page.width),
    })
  );
};
