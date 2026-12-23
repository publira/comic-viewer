import type { Page } from "@playwright/test";

import { viewport } from "#helpers/selectors";

/**
 * Pinches the current spread, from two touches `startSpread` apart to two
 * `endSpread` apart. Desktop Chrome has no pinch of its own, so the gesture is
 * dispatched as the touch events the viewport listens for.
 */
export const pinchViewport = async (
  page: Page,
  startSpread: number,
  endSpread: number
) => {
  await page.locator(viewport).evaluate(
    (element, [start, end]) => {
      const box = element.getBoundingClientRect();
      const centreX = box.x + box.width / 2;
      const centreY = box.y + box.height / 2;

      const touchesAt = (spread: number) =>
        [-spread / 2, spread / 2].map(
          (offset, index) =>
            new Touch({
              clientX: centreX + offset,
              clientY: centreY,
              identifier: index,
              target: element,
            })
        );

      const dispatch = (type: string, touches: Touch[]) => {
        element.dispatchEvent(
          new TouchEvent(type, {
            bubbles: true,
            cancelable: true,
            changedTouches: touches,
            targetTouches: touches,
            touches,
          })
        );
      };

      dispatch("touchstart", touchesAt(start));
      dispatch("touchmove", touchesAt(end));
      dispatch("touchend", []);
    },
    [startSpread, endSpread] as const
  );
};
