import { readFile } from "node:fs/promises";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { sampleComicPages } from "../app/_components/sample-comic-pages.ts";
import { drawSampleComic } from "./sample-comic.ts";

const appsDirectory = path.resolve(import.meta.dirname, "../..");

describe(drawSampleComic, () => {
  it.each(["demo", "demo-tw"])(
    "matches the pages %s serves",
    async (application) => {
      const served = await Promise.all(
        sampleComicPages.map((page) =>
          readFile(
            path.join(appsDirectory, application, "public", page.src),
            "utf-8"
          )
        )
      );

      expect(drawSampleComic()).toStrictEqual(served);
    }
  );
});
