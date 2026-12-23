import type { ScrambledPage } from "./scrambled-tiles";

/** One seed per page, so solving the puzzle of one page solves no other. */
const seeds = [
  1_207_959_301, 418_330_917, 1_930_274_655, 76_512_083, 1_585_046_732,
  903_671_248, 2_051_829_406, 664_190_575,
] as const;

/** The pages `scripts/scramble-pages.ts` of the standard demo prepares. */
export const scrambledSamplePages: readonly ScrambledPage[] = seeds.map(
  (seed, index) => ({
    seed,
    height: 1000,
    id: `page-${index + 1}`,
    src: `/scrambled-pages/page-${index + 1}.jpg`,
    title: `Page ${index + 1}`,
    width: 800,
  })
);
