import { useCallback, useEffect, useRef, useState } from "react";

import { isAvailable } from "./browser-api";
import { readImageSize } from "./image-size";
import { closeDecodedImages } from "./page-image";
import type { DecodedPageImage } from "./page-image";
import { getPageImageRequest } from "./page-image-request";
import type { PageImageRequest } from "./page-image-request";
import { toPageLoadFailure } from "./page-load";
import type { PageLoadError, PageLoadStage, PageLoadStatus } from "./page-load";
import type { SrcsetRequirement } from "./page-srcset";
import { runDataPipeline, runDecodePipeline } from "./plugin";
import type { ViewerPlugin } from "./plugin";
import type { ViewerPage } from "./viewer-context";

const imageMimeTypes = new Map([
  ["avif", "image/avif"],
  ["gif", "image/gif"],
  ["jpeg", "image/jpeg"],
  ["jpg", "image/jpeg"],
  ["png", "image/png"],
  ["svg", "image/svg+xml"],
  ["webp", "image/webp"],
]);

export const getImageMimeType = (
  url: string,
  mimeType?: string
): string | undefined => {
  if (mimeType?.startsWith("image/")) {
    return mimeType;
  }

  const dataUriMatch = /^data:(?<mimeType>[^;,]+)/u.exec(url);

  if (dataUriMatch?.groups?.mimeType?.startsWith("image/")) {
    return dataUriMatch.groups.mimeType;
  }

  const extension = /\.(?<extension>[a-z0-9]+)(?:[?#]|$)/iu
    .exec(url)
    ?.groups?.extension?.toLowerCase();

  return extension === undefined ? undefined : imageMimeTypes.get(extension);
};

export interface PageImage {
  bitmap: DecodedPageImage;
  placeholder: boolean;
}

const getImageMimeTypeOrFallback = (
  sourceUrl: string,
  mimeType?: string
): string =>
  getImageMimeType(sourceUrl, mimeType) ?? "application/octet-stream";

const decodeWithImageElement = async (
  buffer: ArrayBuffer,
  mimeType: string
): Promise<HTMLImageElement> => {
  const bytes = new Uint8Array(buffer);
  let binary = "";

  for (let offset = 0; offset < bytes.length; offset += 0x80_00) {
    binary += String.fromCodePoint(...bytes.subarray(offset, offset + 0x80_00));
  }

  const image = new Image();
  image.src = `data:${mimeType};base64,${btoa(binary)}`;
  await image.decode();

  return image;
};

interface DecodedImage {
  image: DecodedPageImage;
  /** The width an image that came out narrower than its file was asked for. */
  resizedWidth?: number;
}

/**
 * Decodes an image no wider than `maxWidth`, or at its natural size when that
 * is narrower already, so a page is never held at more pixels than it is drawn.
 */
const decodeImage = async (
  buffer: ArrayBuffer,
  sourceUrl: string,
  mimeType?: string,
  maxWidth?: number
): Promise<DecodedImage> => {
  const imageMimeType = getImageMimeTypeOrFallback(sourceUrl, mimeType);
  const blob = new Blob([buffer], { type: imageMimeType });

  const naturalWidth =
    maxWidth === undefined ? undefined : readImageSize(buffer)?.width;

  if (isAvailable(globalThis.createImageBitmap)) {
    try {
      if (
        maxWidth !== undefined &&
        naturalWidth !== undefined &&
        maxWidth < naturalWidth
      ) {
        const image = await createImageBitmap(blob, {
          resizeQuality: "high",
          resizeWidth: maxWidth,
        });

        // A browser that ignores the resize options decodes the full size.
        return image.width < naturalWidth
          ? { image, resizedWidth: maxWidth }
          : { image };
      }

      return { image: await createImageBitmap(blob) };
    } catch {
      // Some browsers cannot decode every image format with createImageBitmap.
    }
  }

  return { image: await decodeWithImageElement(buffer, imageMimeType) };
};

/** Returns the width to decode a page at, or `undefined` for its full size. */
const getDecodeWidth = ({ width }: SrcsetRequirement): number | undefined =>
  Number.isFinite(width) ? Math.max(1, Math.ceil(width)) : undefined;

/** The data of a page decoded narrower than its file, kept to decode it wider. */
interface PageSource {
  buffer: ArrayBuffer;
  url: string;
  width: number;
}

/** Returns the data to decode a page from again, once it is drawn wider. */
const getWiderSourceBuffer = (
  source: PageSource | undefined,
  { requirement, url }: PageImageRequest
): ArrayBuffer | undefined =>
  source?.url === url &&
  (getDecodeWidth(requirement) ?? Number.POSITIVE_INFINITY) > source.width
    ? source.buffer
    : undefined;

const waitForAnimationFrame = (): Promise<void> =>
  // eslint-disable-next-line promise/avoid-new -- The browser exposes a paint boundary through this callback API.
  new Promise((resolve) => {
    if (isAvailable(globalThis.requestAnimationFrame)) {
      requestAnimationFrame(() => {
        resolve();
      });

      return;
    }

    setTimeout(resolve, 0);
  });

/** Waits for the placeholder canvas state to reach a browser paint boundary. */
const waitForVisiblePaint = async (): Promise<void> => {
  await waitForAnimationFrame();
  await waitForAnimationFrame();
};

export const getPageImageKey = (index: number, page: ViewerPage): string =>
  `${index}:${page.src}`;

/** The cached load lifecycle of one page, keyed by its page image key. */
export interface PageLoadEntry<TPage extends ViewerPage = ViewerPage> {
  error?: PageLoadError<TPage>;
  status: PageLoadStatus;
}

export interface ViewportImages<TPage extends ViewerPage = ViewerPage> {
  images: ReadonlyMap<string, PageImage>;
  loadStates: ReadonlyMap<string, PageLoadEntry<TPage>>;
  /** Clears a failed page so the loader attempts it again. */
  retryPage: (index: number) => void;
}

interface UseViewportImagesOptions<TPage extends ViewerPage> {
  cachedIndices: readonly number[];
  /**
   * Returns the size the page at an index is about to be drawn at, which its
   * `srcset` candidate is selected for. No page loads while it is `undefined`,
   * before the viewport has been measured.
   */
  getPageRequirement?: (index: number) => SrcsetRequirement;
  keepImages: boolean;
  onPageLoadError?: (error: PageLoadError<TPage>) => void;
  /** An entry is `undefined` while the metadata of that page is unresolved. */
  pages: readonly (TPage | undefined)[];
  plugins: readonly ViewerPlugin[];
  /**
   * The pages loaded ahead of the reader, beyond the ones the viewport can
   * render. They are cached and evicted like the pages of the rail, but they
   * are queued behind it so they never delay the spread on screen.
   */
  preloadIndices: readonly number[];
  shouldLoadImages: boolean;
}

/** Loads, caches, and releases decoded pages for the active viewport rail. */
export const useViewportImages = <TPage extends ViewerPage>({
  cachedIndices,
  getPageRequirement,
  keepImages,
  onPageLoadError,
  pages,
  plugins,
  preloadIndices,
  shouldLoadImages,
}: UseViewportImagesOptions<TPage>): ViewportImages<TPage> => {
  const [pageImages, setPageImages] = useState<ReadonlyMap<string, PageImage>>(
    () => new Map()
  );

  const [pageLoadStates, setPageLoadStates] = useState<
    ReadonlyMap<string, PageLoadEntry<TPage>>
  >(() => new Map());

  const [retryNonce, setRetryNonce] = useState(0);
  const pageImagesRef = useRef<ReadonlyMap<string, PageImage>>(new Map());

  const pageLoadStatesRef = useRef<ReadonlyMap<string, PageLoadEntry<TPage>>>(
    new Map()
  );

  const cachedImageKeysRef = useRef<ReadonlySet<string>>(new Set());
  const pageLoadControllersRef = useRef(new Map<string, AbortController>());
  // The candidate each cached page was last asked for, which only grows.
  const pageImageRequestsRef = useRef(new Map<string, PageImageRequest>());
  const pageSourcesRef = useRef(new Map<string, PageSource>());
  const retiredImageBitmapsRef = useRef<DecodedPageImage[]>([]);
  const pagesRef = useRef(pages);
  const onPageLoadErrorRef = useRef(onPageLoadError);

  useEffect(() => {
    pagesRef.current = pages;
    onPageLoadErrorRef.current = onPageLoadError;
  }, [onPageLoadError, pages]);

  /** Records the load state of one page. */
  const setLoadState = useCallback(
    (imageKey: string, entry: PageLoadEntry<TPage>): void => {
      const nextStates = new Map(pageLoadStatesRef.current);
      nextStates.set(imageKey, entry);
      pageLoadStatesRef.current = nextStates;
      setPageLoadStates(nextStates);
    },
    []
  );

  /** Forgets the load state of one page. */
  const deleteLoadState = useCallback((imageKey: string): void => {
    const nextStates = new Map(pageLoadStatesRef.current);
    nextStates.delete(imageKey);
    pageLoadStatesRef.current = nextStates;
    setPageLoadStates(nextStates);
  }, []);

  const retryPage = useCallback(
    (index: number) => {
      const page = pagesRef.current[index];

      if (page === undefined) {
        return;
      }

      const imageKey = getPageImageKey(index, page);

      if (pageLoadStatesRef.current.get(imageKey)?.status !== "error") {
        return;
      }

      // A decoded placeholder stays in the cache so it remains visible while
      // the page is fetched again.
      deleteLoadState(imageKey);
      setRetryNonce((nonce) => nonce + 1);
    },
    [deleteLoadState]
  );

  useEffect(() => {
    if (!shouldLoadImages || getPageRequirement === undefined) {
      return;
    }

    const requestedImageKeys = new Set(
      [...cachedIndices, ...preloadIndices].flatMap((index) => {
        const page = pages[index];

        return page === undefined ? [] : [getPageImageKey(index, page)];
      })
    );

    cachedImageKeysRef.current = requestedImageKeys;

    const setPageImage = (index: number, image: PageImage): boolean => {
      const page = pages[index];

      if (page === undefined) {
        closeDecodedImages([image.bitmap]);

        return false;
      }

      const imageKey = getPageImageKey(index, page);

      if (!cachedImageKeysRef.current.has(imageKey)) {
        closeDecodedImages([image.bitmap]);

        return false;
      }

      const previousImage = pageImagesRef.current.get(imageKey);

      if (previousImage !== undefined && previousImage !== image) {
        retiredImageBitmapsRef.current.push(previousImage.bitmap);
      }

      const nextImages = new Map([
        ...pageImagesRef.current.entries(),
        [imageKey, image],
      ]);

      pageImagesRef.current = nextImages;
      setPageImages(nextImages);

      return true;
    };

    const loadPage = async (index: number): Promise<void> => {
      const page = pages[index];

      if (page === undefined) {
        return;
      }

      const imageKey = getPageImageKey(index, page);
      const previousRequest = pageImageRequestsRef.current.get(imageKey);

      const request = getPageImageRequest(
        page,
        getPageRequirement(index),
        previousRequest
      );

      const { url } = request;

      // A preload queued behind the rail is dropped when the reader moves away
      // from the page before its load starts.
      if (!cachedImageKeysRef.current.has(imageKey)) {
        return;
      }

      // A page decoded narrower than its file is decoded wider from its data.
      const sourceBuffer = getWiderSourceBuffer(
        pageSourcesRef.current.get(imageKey),
        request
      );

      // A page loading or settled on its candidate is reloaded only after an
      // eviction or an explicit retry.
      if (
        sourceBuffer === undefined &&
        previousRequest?.url === url &&
        (pageLoadControllersRef.current.has(imageKey) ||
          pageLoadStatesRef.current.has(imageKey))
      ) {
        // A load on its way reads the grown requirement once it starts decoding.
        pageImageRequestsRef.current.set(imageKey, request);

        return;
      }

      // A larger candidate supersedes a smaller one still on its way.
      pageLoadControllersRef.current.get(imageKey)?.abort();
      const abortController = new AbortController();
      pageLoadControllersRef.current.set(imageKey, abortController);
      pageImageRequestsRef.current.set(imageKey, request);
      // The load takes the kept data, so a decode that fails is not retried.
      pageSourcesRef.current.delete(imageKey);

      // A page already drawn stays loaded while a larger candidate replaces it.
      const holdsPage = (): boolean =>
        pageImagesRef.current.get(imageKey)?.placeholder === false;

      if (!holdsPage()) {
        setLoadState(imageKey, { status: "loading" });
      }

      const releasePageLoad = (): void => {
        if (pageLoadControllersRef.current.get(imageKey) === abortController) {
          pageLoadControllersRef.current.delete(imageKey);
        }
      };

      /** Drops the load state of a page the rail no longer wants cached. */
      const abandonPageLoad = (): void => {
        releasePageLoad();

        if (!pageLoadStatesRef.current.has(imageKey)) {
          return;
        }

        deleteLoadState(imageKey);
      };

      const failPageLoad = (
        cause: unknown,
        fallbackStage: PageLoadStage
      ): void => {
        releasePageLoad();

        if (
          abortController.signal.aborted ||
          !cachedImageKeysRef.current.has(imageKey)
        ) {
          return;
        }

        const pageLoadError: PageLoadError<TPage> = {
          ...toPageLoadFailure(cause, fallbackStage),
          index,
          page,
        };

        // A failed upgrade leaves the page drawn from the image it holds.
        if (!holdsPage()) {
          setLoadState(imageKey, { error: pageLoadError, status: "error" });
        }

        onPageLoadErrorRef.current?.(pageLoadError);
      };

      /** Reads the width to decode at as the slot stands when decoding starts. */
      const getLatestDecodeWidth = (): number | undefined =>
        getDecodeWidth(
          (pageImageRequestsRef.current.get(imageKey) ?? request).requirement
        );

      /** Keeps the data of a page decoded narrower than its file. */
      const keepPageSource = (
        buffer: ArrayBuffer,
        resizedWidth: number | undefined
      ): void => {
        if (resizedWidth === undefined) {
          pageSourcesRef.current.delete(imageKey);

          return;
        }

        pageSourcesRef.current.set(imageKey, {
          buffer,
          url,
          width: resizedWidth,
        });
        // The slot may have grown while the page was being decoded.
        void loadPage(index);
      };

      const bufferPromise = (async (): Promise<
        { buffer: ArrayBuffer } | { error: unknown }
      > => {
        if (sourceBuffer !== undefined) {
          return { buffer: sourceBuffer };
        }

        try {
          return {
            buffer: await runDataPipeline(
              { signal: abortController.signal, page, url },
              plugins
            ),
          };
        } catch (error) {
          return { error };
        }
      })();

      if (
        page.placeholder !== undefined &&
        !pageImagesRef.current.has(imageKey)
      ) {
        try {
          const placeholderBuffer = await runDataPipeline(
            { page, signal: abortController.signal, url: page.placeholder },
            []
          );

          const { image: placeholderBitmap } = await decodeImage(
            placeholderBuffer,
            page.placeholder
          );

          // A superseded load must not cover the image a later one has drawn.
          if (abortController.signal.aborted) {
            closeDecodedImages([placeholderBitmap]);
            releasePageLoad();

            return;
          }

          if (
            !setPageImage(index, {
              bitmap: placeholderBitmap,
              placeholder: true,
            })
          ) {
            abandonPageLoad();

            return;
          }

          await waitForVisiblePaint();
        } catch {
          // A placeholder is best-effort: only the full page decides the outcome.
        }
      }

      const result = await bufferPromise;

      if ("error" in result) {
        failPageLoad(result.error, "fetch");

        return;
      }

      let bitmap: DecodedPageImage;
      let resizedWidth: number | undefined;

      try {
        ({ image: bitmap, resizedWidth } = await decodeImage(
          result.buffer,
          url,
          page.mimeType,
          getLatestDecodeWidth()
        ));
      } catch (error) {
        failPageLoad(error, "decode");

        return;
      }

      try {
        // The decode pipeline owns the image it is handed, so a hook that
        // throws leaves nothing here to release.
        bitmap = await runDecodePipeline(
          {
            image: bitmap,
            signal: abortController.signal,
            url,
            page,
          },
          plugins
        );
      } catch (error) {
        failPageLoad(error, "image-transform");

        return;
      }

      // A superseded load must not replace the larger image that follows it.
      if (abortController.signal.aborted) {
        closeDecodedImages([bitmap]);
        releasePageLoad();

        return;
      }

      if (setPageImage(index, { bitmap, placeholder: false })) {
        setLoadState(imageKey, { status: "loaded" });
        releasePageLoad();
        keepPageSource(result.buffer, resizedWidth);

        return;
      }

      abandonPageLoad();
    };

    void (async () => {
      // The spread on screen is what the reader waits for, so the pages beyond
      // the rail are queued only once the rail's own loads have run.
      await Promise.all(cachedIndices.map(loadPage));
      await Promise.all(preloadIndices.map(loadPage));
    })();
  }, [
    cachedIndices,
    deleteLoadState,
    getPageRequirement,
    pages,
    plugins,
    preloadIndices,
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- A retry re-runs the loader for a page that has already settled.
    retryNonce,
    setLoadState,
    shouldLoadImages,
  ]);

  useEffect(() => {
    if (!shouldLoadImages || keepImages) {
      return;
    }

    const retainedImageKeys = new Set(
      [...cachedIndices, ...preloadIndices].flatMap((index) => {
        const page = pages[index];

        return page === undefined ? [] : [getPageImageKey(index, page)];
      })
    );

    const nextImages = new Map(pageImagesRef.current);
    const expiredImages: DecodedPageImage[] = [];

    for (const [key, image] of nextImages) {
      if (!retainedImageKeys.has(key)) {
        expiredImages.push(image.bitmap);
        nextImages.delete(key);
      }
    }

    for (const [key, controller] of pageLoadControllersRef.current) {
      if (!retainedImageKeys.has(key)) {
        controller.abort();
        pageLoadControllersRef.current.delete(key);
      }
    }

    for (const key of pageImageRequestsRef.current.keys()) {
      if (!retainedImageKeys.has(key)) {
        pageImageRequestsRef.current.delete(key);
        pageSourcesRef.current.delete(key);
      }
    }

    const nextLoadStates = new Map(pageLoadStatesRef.current);

    for (const key of nextLoadStates.keys()) {
      if (!retainedImageKeys.has(key)) {
        nextLoadStates.delete(key);
      }
    }

    if (nextLoadStates.size !== pageLoadStatesRef.current.size) {
      pageLoadStatesRef.current = nextLoadStates;
      // oxlint-disable-next-line react/set-state-in-effect -- An evicted page must forget its outcome so it reloads when it returns.
      setPageLoadStates(nextLoadStates);
    }

    if (expiredImages.length > 0) {
      closeDecodedImages(expiredImages);
      pageImagesRef.current = nextImages;
      // oxlint-disable-next-line react/set-state-in-effect -- Pages are evicted only after their transition DOM has unmounted.
      setPageImages(nextImages);
    }
  }, [cachedIndices, keepImages, pages, preloadIndices, shouldLoadImages]);

  useEffect(() => {
    // A replaced image is drawn by nothing once its replacement has committed,
    // so a resize upgrade does not hold both until the next eviction.
    if (retiredImageBitmapsRef.current.length > 0) {
      closeDecodedImages(retiredImageBitmapsRef.current);
      retiredImageBitmapsRef.current = [];
    }
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- The images are what retires the ones they replaced.
  }, [pageImages]);

  useEffect(
    () => () => {
      for (const controller of pageLoadControllersRef.current.values()) {
        controller.abort();
      }

      pageLoadControllersRef.current.clear();
      closeDecodedImages([
        ...[...pageImagesRef.current.values()].map((image) => image.bitmap),
        ...retiredImageBitmapsRef.current,
      ]);
      // `<Activity>` runs this cleanup when it hides the viewer, and React
      // Strict Mode when it simulates an unmount, and both keep the state for
      // when the effects run again. The state is emptied with the refs, so a
      // page shown again is drawn from a fresh load rather than from a bitmap
      // closed above, and an aborted "loading" entry does not keep the next
      // effect from starting a fresh request.
      pageImageRequestsRef.current.clear();
      pageSourcesRef.current.clear();
      pageImagesRef.current = new Map();
      pageLoadStatesRef.current = new Map();
      retiredImageBitmapsRef.current = [];
      setPageImages(new Map());
      setPageLoadStates(new Map());
    },
    []
  );

  return { images: pageImages, loadStates: pageLoadStates, retryPage };
};
