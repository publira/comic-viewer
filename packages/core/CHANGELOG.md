# Changelog

## [1.0.3](https://github.com/publira/comic-viewer/compare/v1.0.2...v1.0.3) (2026-12-23)


### Bug Fixes

* **core:** enlarge the touch targets of the toolbar controls ([#732](https://github.com/publira/comic-viewer/issues/732)) ([10e39e5](https://github.com/publira/comic-viewer/commit/10e39e57b3e8d295c292b9d8bee8ebdd1d86ebf0))
* **core:** keep keyboard focus out of offscreen spreads ([#725](https://github.com/publira/comic-viewer/issues/725)) ([6f693c4](https://github.com/publira/comic-viewer/commit/6f693c4a442c390515c66a259850c08c8ef74ffd))
* **core:** let panning reach every edge of a page ([#726](https://github.com/publira/comic-viewer/issues/726)) ([c37f002](https://github.com/publira/comic-viewer/commit/c37f002b53ff5966476b7fcf152a2e8aed63ba3d))
* **core:** pan a page taller than the viewport at fit to width ([#730](https://github.com/publira/comic-viewer/issues/730)) ([aa80b20](https://github.com/publira/comic-viewer/commit/aa80b20204c661b0a4ab9318960ea572d110369b))
* **core:** show the spread of the page being read in double-page mode ([#739](https://github.com/publira/comic-viewer/issues/739)) ([b393858](https://github.com/publira/comic-viewer/commit/b393858cf6bd5bd46555261e56662e4c88f48cf8))
* **core:** turn back through whole spreads after a spread page is forgotten ([#742](https://github.com/publira/comic-viewer/issues/742)) ([b773de9](https://github.com/publira/comic-viewer/commit/b773de914426e614bd156106ccc18b6ac59a48ea))

## [1.0.2](https://github.com/publira/comic-viewer/compare/v1.0.1...v1.0.2) (2026-12-20)


### Bug Fixes

* **core:** load the pages again when a viewer hidden by Activity is shown ([#697](https://github.com/publira/comic-viewer/issues/697)) ([48fb0c7](https://github.com/publira/comic-viewer/commit/48fb0c7cb08cb01d80c94a56face6c5123e68057)), refs [#696](https://github.com/publira/comic-viewer/issues/696)

## [1.0.1](https://github.com/publira/comic-viewer/compare/v1.0.0...v1.0.1) (2026-12-07)


### Bug Fixes

* **core:** keep a slot page mounted when the rail regroups the spreads around it ([#626](https://github.com/publira/comic-viewer/issues/626)) ([2ed319b](https://github.com/publira/comic-viewer/commit/2ed319bc39937b2159be837ae1854f804286c210)), closes [#625](https://github.com/publira/comic-viewer/issues/625)

## [1.0.0](https://github.com/publira/comic-viewer/compare/v0.12.0...v1.0.0) (2026-10-25)


### ⚠ BREAKING CHANGES

* **core:** @publira/comic-viewer/core.css no longer resolves; import @publira/comic-viewer/default.css instead.

### Features

* **core:** remove the core.css alias and state the versioning policy ([#463](https://github.com/publira/comic-viewer/issues/463)) ([ddf4158](https://github.com/publira/comic-viewer/commit/ddf4158b007d9f5ca04f83154a19ae0a279956c0))

## [0.12.0](https://github.com/publira/comic-viewer/compare/v0.11.0...v0.12.0) (2026-10-24)


### Features

* **core:** group viewport gestures under one option and scope the arrow keys to the viewer ([#456](https://github.com/publira/comic-viewer/issues/456)) ([0241b0e](https://github.com/publira/comic-viewer/commit/0241b0eb6a071ebf5acf7fa0032b76c9aefc186e))
* **core:** let a renderPage viewport take a layout template and the page rail ([#464](https://github.com/publira/comic-viewer/issues/464)) ([e844424](https://github.com/publira/comic-viewer/commit/e844424e0aa7c09fb0e535f9880bfddca51f9845)), closes [#458](https://github.com/publira/comic-viewer/issues/458)
* **core:** let pages drawn through renderPage leave out src ([#455](https://github.com/publira/comic-viewer/issues/455)) ([d8ae81c](https://github.com/publira/comic-viewer/commit/d8ae81cc20429c8e63cfeb23a0a25343df1b6ff1)), closes [#430](https://github.com/publira/comic-viewer/issues/430)
* **core:** let the viewer context set the zoom scale ([#460](https://github.com/publira/comic-viewer/issues/460)) ([e7879ae](https://github.com/publira/comic-viewer/commit/e7879ae6689b2c2b87af883479ba85017c3b0ce8)), closes [#432](https://github.com/publira/comic-viewer/issues/432)


### Bug Fixes

* **core:** separate the translate() arguments in the Tailwind CSS example ([#462](https://github.com/publira/comic-viewer/issues/462)) ([c8d83b3](https://github.com/publira/comic-viewer/commit/c8d83b36535b1942a9d8816001c1600886f87ca3)), closes [#459](https://github.com/publira/comic-viewer/issues/459)

## [0.11.0](https://github.com/publira/comic-viewer/compare/v0.10.2...v0.11.0) (2026-10-23)


### ⚠ BREAKING CHANGES

* **core:** compose customFetch hooks as middleware ([#442](https://github.com/publira/comic-viewer/issues/442))

### Features

* **core:** compose customFetch hooks as middleware ([#442](https://github.com/publira/comic-viewer/issues/442)) ([a056e3b](https://github.com/publira/comic-viewer/commit/a056e3bb6e84d645caef198a3c3e13198a37e854)), closes [#428](https://github.com/publira/comic-viewer/issues/428)
* **core:** decode page images at the size they are drawn ([#452](https://github.com/publira/comic-viewer/issues/452)) ([1b45c12](https://github.com/publira/comic-viewer/commit/1b45c1242c4886aa2f622ef1f1c91277174bdd4a))
* **core:** fetch the srcset candidate the page slot needs ([#449](https://github.com/publira/comic-viewer/issues/449)) ([e3ee8f9](https://github.com/publira/comic-viewer/commit/e3ee8f94f014ab0ac5c4d30f29b7fba63cc625e4))
* **core:** let a page whose resolvePage call failed be resolved again ([#450](https://github.com/publira/comic-viewer/issues/450)) ([de2b928](https://github.com/publira/comic-viewer/commit/de2b928b36b9ad6cecc0f19c52cda95e26aeb840))
* **core:** make the viewport a named region instead of a button ([#444](https://github.com/publira/comic-viewer/issues/444)) ([b9f1543](https://github.com/publira/comic-viewer/commit/b9f1543a142856b0569ff2720a2443745c7b832e))
* **core:** offer controlled props for the reader settings ([#447](https://github.com/publira/comic-viewer/issues/447)) ([d491f93](https://github.com/publira/comic-viewer/commit/d491f9301cc25a2fc77b8b0f5ad17f48c8698d5b))
* **core:** parse srcset on ViewerPage and select a candidate ([#443](https://github.com/publira/comic-viewer/issues/443)) ([ab224cb](https://github.com/publira/comic-viewer/commit/ab224cbe5dff995d74ece376852053c6ed5dd382))
* **core:** ship a use client directive and check the packed tarball in consumers ([#448](https://github.com/publira/comic-viewer/issues/448)) ([af20610](https://github.com/publira/comic-viewer/commit/af20610da928d5f73679c6099b80767c76ad7125))

## [0.10.2](https://github.com/publira/comic-viewer/compare/v0.10.1...v0.10.2) (2026-10-22)


### Bug Fixes

* **deps:** update react monorepo to v19.3.1 ([#401](https://github.com/publira/comic-viewer/issues/401)) ([f66e0e0](https://github.com/publira/comic-viewer/commit/f66e0e0ddf0f2106eb88b1346d9f946f99634078))

## [0.10.1](https://github.com/publira/comic-viewer/compare/comic-viewer-v0.10.0...comic-viewer-v0.10.1) (2026-10-22)


### Bug Fixes

* **deps:** update react monorepo to v19.3.1 ([#401](https://github.com/publira/comic-viewer/issues/401)) ([f66e0e0](https://github.com/publira/comic-viewer/commit/f66e0e0ddf0f2106eb88b1346d9f946f99634078))

## [0.10.0](https://github.com/publira/comic-viewer/compare/comic-viewer-v0.9.0...comic-viewer-v0.10.0) (2026-10-04)


### Features

* **core:** let PageProgressSlider format its aria-valuetext ([#336](https://github.com/publira/comic-viewer/issues/336)) ([3afa632](https://github.com/publira/comic-viewer/commit/3afa632a49ac508cac72906a8532f66edad47b1e))

## [0.9.0](https://github.com/publira/comic-viewer/compare/comic-viewer-v0.8.0...comic-viewer-v0.9.0) (2026-09-16)


### Features

* **core:** move the pages with the reading-progress thumb ([#266](https://github.com/publira/comic-viewer/issues/266)) ([94fed3c](https://github.com/publira/comic-viewer/commit/94fed3ce635b62deb3957f97214aa80edaeaa7e2))


### Bug Fixes

* **deps:** update react monorepo to v19.3.0 ([#249](https://github.com/publira/comic-viewer/issues/249)) ([b729246](https://github.com/publira/comic-viewer/commit/b729246ae2d0f534228a8c1839202eab2e4a862e))

## [0.8.0](https://github.com/publira/comic-viewer/compare/comic-viewer-v0.7.0...comic-viewer-v0.8.0) (2026-09-09)


### ⚠ BREAKING CHANGES

* **core:** allow more than one StartPage and EndPage ([#221](https://github.com/publira/comic-viewer/issues/221))

### Features

* **core:** add a draggable page slider to the reading progress ([#216](https://github.com/publira/comic-viewer/issues/216)) ([807c7e0](https://github.com/publira/comic-viewer/commit/807c7e0eb0b1a618d7b564ef85708f5e550d24ab))
* **core:** add an afterDecode hook and an image preload window ([#225](https://github.com/publira/comic-viewer/issues/225)) ([93056da](https://github.com/publira/comic-viewer/commit/93056da71a0e66da99483af90dfbba0f48e13914))
* **core:** add opt-in toggles for view mode, reading direction, and page fit ([#215](https://github.com/publira/comic-viewer/issues/215)) ([ee96287](https://github.com/publira/comic-viewer/commit/ee96287043eb3bbbcec6c2df01d47e23b6fb912a))
* **core:** allow more than one StartPage and EndPage ([#221](https://github.com/publira/comic-viewer/issues/221)) ([7b25757](https://github.com/publira/comic-viewer/commit/7b2575713be65f9bd5e1d9ea3bff895e1090f47d))
* **core:** expose the zoom scale through the viewer context ([#223](https://github.com/publira/comic-viewer/issues/223)) ([b67cad2](https://github.com/publira/comic-viewer/commit/b67cad23759c027a9a3c8ec9f2542ae0490e4b7d))
* **core:** rename core.css to default.css and keep core.css as an alias ([#213](https://github.com/publira/comic-viewer/issues/213)) ([ab357b8](https://github.com/publira/comic-viewer/commit/ab357b8e6b7d0e166ea2b548a8781119a9b94334))
* **core:** support a page that is a single-image spread ([#226](https://github.com/publira/comic-viewer/issues/226)) ([288d367](https://github.com/publira/comic-viewer/commit/288d367563f3cf95e32209c61d0d76bb36192c6a)), closes [#201](https://github.com/publira/comic-viewer/issues/201)

## [0.7.0](https://github.com/publira/comic-viewer/compare/comic-viewer-v0.6.1...comic-viewer-v0.7.0) (2026-09-02)


### Features

* **core:** add StartPage and EndPage for content around the document ([#176](https://github.com/publira/comic-viewer/issues/176)) ([a9f3f0d](https://github.com/publira/comic-viewer/commit/a9f3f0d54b3bb6c0fb7f6de43549f3cb7a5a5fe5))
* **core:** resolve page metadata on demand ([#172](https://github.com/publira/comic-viewer/issues/172)) ([3039ff9](https://github.com/publira/comic-viewer/commit/3039ff903471425d0415ed4bcad94a74f831165a))

## [0.6.1](https://github.com/publira/comic-viewer/compare/comic-viewer-v0.6.0...comic-viewer-v0.6.1) (2026-08-24)


### Bug Fixes

* **core:** meet the pages of a spread at the gutter ([#151](https://github.com/publira/comic-viewer/issues/151)) ([1fa6dea](https://github.com/publira/comic-viewer/commit/1fa6dea0a38403528961727a6ea610dd5a6905ea)), closes [#146](https://github.com/publira/comic-viewer/issues/146)
* **core:** place an unpaired page on its facing side ([#148](https://github.com/publira/comic-viewer/issues/148)) ([47ed746](https://github.com/publira/comic-viewer/commit/47ed746bc500a3d9466295caa833eb515ad3b097)), closes [#147](https://github.com/publira/comic-viewer/issues/147)

## [0.6.0](https://github.com/publira/comic-viewer/compare/comic-viewer-v0.5.1...comic-viewer-v0.6.0) (2026-08-24)


### Features

* **core:** export ComicViewer.Root instead of an Object.assign compound component ([#130](https://github.com/publira/comic-viewer/issues/130)) ([c3ce4c8](https://github.com/publira/comic-viewer/commit/c3ce4c817dacc8b5c1a3240e641c5089f7e019ad))
* **core:** expose page load state, errors, and retry ([#137](https://github.com/publira/comic-viewer/issues/137)) ([1fd98a2](https://github.com/publira/comic-viewer/commit/1fd98a2131f6132888f94cbfdfd6bfc09e95a4d4)), closes [#123](https://github.com/publira/comic-viewer/issues/123)
* **core:** pass loading context to page plugins ([#140](https://github.com/publira/comic-viewer/issues/140)) ([beef6e9](https://github.com/publira/comic-viewer/commit/beef6e9a78a681ab50b64a85eeef97d32d27d9b3)), closes [#121](https://github.com/publira/comic-viewer/issues/121)
* **core:** place PageProgress in the Toolbar ([#132](https://github.com/publira/comic-viewer/issues/132)) ([8ce62b4](https://github.com/publira/comic-viewer/commit/8ce62b4fc57cb2669c06a3218621e681103ad645))
* **demo-tw:** add Tailwind CSS reference application ([#143](https://github.com/publira/comic-viewer/issues/143)) ([08211ab](https://github.com/publira/comic-viewer/commit/08211ab00df0f3e62918646669382dfa1231f3ec))


### Bug Fixes

* **core:** clear stale canvas while page loads ([#139](https://github.com/publira/comic-viewer/issues/139)) ([460b402](https://github.com/publira/comic-viewer/commit/460b4028ff89482ce0b9fac118742f5cc296d9c6)), closes [#134](https://github.com/publira/comic-viewer/issues/134)
* **core:** scope theme variables to viewer root ([#135](https://github.com/publira/comic-viewer/issues/135)) ([44805a4](https://github.com/publira/comic-viewer/commit/44805a43f3e7b3c275b803b527e55c134cffc7d6))

## [0.5.1](https://github.com/publira/comic-viewer/compare/comic-viewer-v0.5.0...comic-viewer-v0.5.1) (2026-08-23)


### Bug Fixes

* **core:** expose viewport layout primitives ([#114](https://github.com/publira/comic-viewer/issues/114)) ([338aeea](https://github.com/publira/comic-viewer/commit/338aeea82afb847535e845bb8b4ed3740aa7b910))

## [0.5.0](https://github.com/publira/comic-viewer/compare/comic-viewer-v0.4.0...comic-viewer-v0.5.0) (2026-08-23)


### Features

* **core:** add touch zoom and pan controls ([#110](https://github.com/publira/comic-viewer/issues/110)) ([dff994e](https://github.com/publira/comic-viewer/commit/dff994e5a710b899cc2316f225e73acec27bc034))


### Bug Fixes

* **core:** continue swipe momentum into page turn ([#112](https://github.com/publira/comic-viewer/issues/112)) ([45f1192](https://github.com/publira/comic-viewer/commit/45f1192bf403392c61d2005234cee8df7d38e883))
* **core:** retain adjacent pages during page turns ([#107](https://github.com/publira/comic-viewer/issues/107)) ([9382119](https://github.com/publira/comic-viewer/commit/938211973500b06033161ddf53de8de0949354bb))

## [0.4.0](https://github.com/publira/comic-viewer/compare/comic-viewer-v0.3.0...comic-viewer-v0.4.0) (2026-08-23)


### Features

* **core:** expose composable viewer primitives ([#97](https://github.com/publira/comic-viewer/issues/97)) ([4204784](https://github.com/publira/comic-viewer/commit/420478414688ea59c1818e8885671022a4a85bcf))
* **core:** support controlled page navigation ([#99](https://github.com/publira/comic-viewer/issues/99)) ([6bbdfe4](https://github.com/publira/comic-viewer/commit/6bbdfe4e67c7491be249b6715529ec3f5275b43b))


### Bug Fixes

* **core:** correct mobile swipe navigation ([#101](https://github.com/publira/comic-viewer/issues/101)) ([e3cd2dd](https://github.com/publira/comic-viewer/commit/e3cd2dde7df9f9af201bcb6abbd55967c91a0de7))
* **core:** toggle reading progress visibility ([#103](https://github.com/publira/comic-viewer/issues/103)) ([1e775c0](https://github.com/publira/comic-viewer/commit/1e775c088ef2f2fa7f75ef13aca92fd7e317b97a))

## [0.3.0](https://github.com/publira/comic-viewer/compare/comic-viewer-v0.2.1...comic-viewer-v0.3.0) (2026-08-23)


### Features

* **core:** add accessible page navigation controls ([#86](https://github.com/publira/comic-viewer/issues/86)) ([c3e8605](https://github.com/publira/comic-viewer/commit/c3e8605a3c5d421c85c928a0c6f4f77f38749a37))
* **core:** configure double-page spread start ([#95](https://github.com/publira/comic-viewer/issues/95)) ([0c51872](https://github.com/publira/comic-viewer/commit/0c518726103b24c9d3616935a92e981ab6d65756))


### Bug Fixes

* **core:** normalize invalid page indexes ([#91](https://github.com/publira/comic-viewer/issues/91)) ([1f4baca](https://github.com/publira/comic-viewer/commit/1f4bacafb3bd643c54b39002ad8538d1c80ef8e4))
* **core:** respect reading direction for swipe navigation ([#92](https://github.com/publira/comic-viewer/issues/92)) ([eea86bc](https://github.com/publira/comic-viewer/commit/eea86bcfcd1996c45cb3894c4bdd6b0659b10399)), closes [#79](https://github.com/publira/comic-viewer/issues/79)
* prevent arrow navigation from interactive controls ([#93](https://github.com/publira/comic-viewer/issues/93)) ([1aa9511](https://github.com/publira/comic-viewer/commit/1aa9511e7a8c32d3911cc3c65c525c6f2068bac6)), closes [#83](https://github.com/publira/comic-viewer/issues/83)

## [0.2.1](https://github.com/publira/comic-viewer/compare/comic-viewer-v0.2.0...comic-viewer-v0.2.1) (2026-08-22)


### Bug Fixes

* **core:** clamp current index when pages shrink ([#84](https://github.com/publira/comic-viewer/issues/84)) ([7d0d531](https://github.com/publira/comic-viewer/commit/7d0d53189ff3a421f919a681f37a11b5caf7b2d6)), closes [#78](https://github.com/publira/comic-viewer/issues/78)

## [0.2.0](https://github.com/publira/comic-viewer/compare/comic-viewer-v0.1.0...comic-viewer-v0.2.0) (2026-08-22)


### Features

* **release:** automate core package releases ([#70](https://github.com/publira/comic-viewer/issues/70)) ([fd8613e](https://github.com/publira/comic-viewer/commit/fd8613e5a4c40a699e3f8fc1f9b1316d48f5c320))
