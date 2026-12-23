import type { Page } from "@playwright/test";

/** How far a channel may leave the expected range and still look alike. */
const CHANNEL_TOLERANCE = 20;

/**
 * Compares two screenshots of the same size, and returns the share of the
 * pixels in the first that do not belong where they are: a pixel does when it
 * lies in the range the second spans around the same place. That lets an
 * outline move by a fraction of a pixel, while a gap as thin as one pixel is
 * still found.
 *
 * The screenshots are decoded in a blank page of their own, apart from the page
 * under test, whose canvases a test may be counting.
 */
export const comparePixels = async (
  page: Page,
  actual: Buffer,
  expected: Buffer
): Promise<number> => {
  const comparisonPage = await page.context().newPage();

  try {
    return await comparisonPage.evaluate(
      async ({ sources, tolerance }) => {
        const [first, second] = await Promise.all(
          sources.map(async (source) => {
            const image = new Image();
            image.src = `data:image/png;base64,${source}`;
            await image.decode();

            const canvas = new OffscreenCanvas(image.width, image.height);
            const context = canvas.getContext("2d");

            if (context === null) {
              throw new Error("The screenshots could not be decoded.");
            }

            context.drawImage(image, 0, 0);

            return context.getImageData(0, 0, image.width, image.height);
          })
        );

        const { height, width } = first;

        if (second.width !== width || second.height !== height) {
          throw new Error("The screenshots differ in size.");
        }

        const offsets = [-1, 0, 1].flatMap((y) =>
          [-1, 0, 1].map((x) => ({ x, y }))
        );

        /** Whether a channel lies in the range `second` spans around it. */
        const isInRange = (x: number, y: number, channel: number) => {
          let lowest = 255;
          let highest = 0;

          for (const offset of offsets) {
            // Past an edge of the image, the pixel on the edge stands in.
            const column = Math.min(width - 1, Math.max(0, x + offset.x));
            const row = Math.min(height - 1, Math.max(0, y + offset.y));
            const value = second.data[(row * width + column) * 4 + channel];
            lowest = Math.min(lowest, value);
            highest = Math.max(highest, value);
          }

          const value = first.data[(y * width + x) * 4 + channel];

          return value >= lowest - tolerance && value <= highest + tolerance;
        };

        let misplaced = 0;

        for (let pixel = 0; pixel < width * height; pixel += 1) {
          const x = pixel % width;
          const y = Math.floor(pixel / width);

          if ([0, 1, 2].some((channel) => !isInRange(x, y, channel))) {
            misplaced += 1;
          }
        }

        return misplaced / (width * height);
      },
      {
        sources: [actual.toString("base64"), expected.toString("base64")],
        tolerance: CHANNEL_TOLERANCE,
      }
    );
  } finally {
    await comparisonPage.close();
  }
};
