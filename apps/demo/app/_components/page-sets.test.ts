import { describe, expect, it } from "vitest";

import { defaultPageSet, getPageSet, pageSets, withPageSet } from "./page-sets";

const comic = getPageSet(new URLSearchParams("pages=sample-comic"));

describe(getPageSet, () => {
  it("finds the set the URL names", () => {
    expect(comic.id).toBe("sample-comic");
  });

  it.each(["", "pages=", "pages=unknown"])(
    "falls back to the default set for %j",
    (query) => {
      expect(getPageSet(new URLSearchParams(query))).toBe(defaultPageSet);
    }
  );
});

describe(withPageSet, () => {
  it.each([
    ["/", "/?pages=sample-comic"],
    ["/recipes/lazy?a=1#code", "/recipes/lazy?a=1&pages=sample-comic#code"],
    [
      "http://127.0.0.1:4000/recipes/lazy",
      "http://127.0.0.1:4000/recipes/lazy?pages=sample-comic",
    ],
  ])("names a set in %s", (href, expected) => {
    expect(withPageSet(href, comic)).toBe(expected);
  });

  it("leaves the default set out of the URL", () => {
    expect(withPageSet("/?pages=sample-comic&a=1", defaultPageSet)).toBe(
      "/?a=1"
    );
  });
});

describe("the page sets", () => {
  it("keep their saved positions apart", () => {
    const suffixes = pageSets.map(({ documentIdSuffix }) => documentIdSuffix);

    expect(new Set(suffixes).size).toBe(pageSets.length);
  });

  it.each(pageSets)("$id has pages for every example", ({ pages }) => {
    const lists: (readonly { id: string }[])[] = Object.values(pages);

    for (const list of lists) {
      const ids = list.map(({ id }) => id);

      expect(ids.length).toBeGreaterThan(0);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});
