# The Long String

The artwork of the six-page comic on `/features/sample-comic` in both demos. The story and the drawings were made for this repository, with no third-party artwork, and are covered by its [Apache License 2.0](../../../../LICENSE).

The lettering is set in [Comic Neue](https://github.com/crozynski/comicneue) Bold, copyright 2014 The Comic Neue Project Authors, under the [SIL Open Font License 1.1](https://openfontlicense.org/). It is stored as outlines, so the font itself is not part of the repository, and no attribution is required to reuse the pages.

Pages 3 and 4 hold the same 1600 by 1000 drawing and differ only in their `viewBox`, so the artwork meets exactly at the gutter. Change both together.

After a change, render the pages into the public directories of both demos:

```bash
pnpm --filter @publira/comic-viewer-demo render-sample-comic
```
