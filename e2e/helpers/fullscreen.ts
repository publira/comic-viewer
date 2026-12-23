import type { Page } from "@playwright/test";

/** Refuses the first fullscreen requests of a page, and grants the later ones. */
export const refuseFullscreenRequests = async (
  page: Page,
  refusalCount: number
): Promise<void> => {
  await page.addInitScript((count) => {
    const { requestFullscreen } = Element.prototype;
    let refusals = count;

    Object.defineProperty(Element.prototype, "requestFullscreen", {
      value(this: Element, options?: FullscreenOptions) {
        if (refusals > 0) {
          refusals -= 1;

          return Promise.reject(new TypeError("Permissions check failed"));
        }

        return requestFullscreen.call(this, options);
      },
    });
  }, refusalCount);
};
