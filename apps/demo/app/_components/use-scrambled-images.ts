"use client";

import { useCallback, useRef, useState } from "react";

export type ScrambledImageStatus = "error" | "loaded" | "loading";

export interface ScrambledImages {
  getStatus: (src: string) => ScrambledImageStatus;
  /** Loads an atlas, unless it is loaded already or on its way. */
  load: (src: string) => Promise<void>;
}

/**
 * Loads the scrambled atlases a reader draws its tiles from. The viewer loads
 * nothing for a page drawn through `renderPage`, and a CSS background reports
 * neither its arrival nor its failure, so the reader has to ask for each image
 * itself. The state is kept above the pages because the page rail mounts a page
 * anew on every turn, and a page already loaded must not start over.
 */
export const useScrambledImages = (): ScrambledImages => {
  // Holding on to the elements keeps the images in the memory of the browser,
  // where the background of a tile mounted later finds them without a request.
  const imagesRef = useRef(new Map<string, HTMLImageElement>());

  const [statuses, setStatuses] = useState<
    ReadonlyMap<string, ScrambledImageStatus>
  >(new Map());

  const load = useCallback(async (src: string) => {
    const images = imagesRef.current;

    if (images.has(src)) {
      return;
    }

    const setStatus = (status: ScrambledImageStatus) => {
      setStatuses((current) => new Map(current).set(src, status));
    };

    const image = new Image();
    images.set(src, image);
    setStatus("loading");
    image.src = src;

    try {
      await image.decode();
      setStatus("loaded");
    } catch {
      // Forgetting the image is what lets the next call ask for it again.
      images.delete(src);
      setStatus("error");
    }
  }, []);

  const getStatus = useCallback(
    (src: string) => statuses.get(src) ?? "loading",
    [statuses]
  );

  return { getStatus, load };
};
