import { defineConfig } from "oxlint";
import antiSlop from "ultracite/oxlint/anti-slop";
import core from "ultracite/oxlint/core";
import { jsPluginSettings, selectJsPlugins } from "ultracite/oxlint/js-plugins";
import next from "ultracite/oxlint/next";
import nextJsPlugins from "ultracite/oxlint/next/js-plugins";
import react from "ultracite/oxlint/react";
import vitest from "ultracite/oxlint/vitest";

const jsPlugins = selectJsPlugins(["github", "sonarjs", "react-doctor"]);

export default defineConfig({
  extends: [core, react, next, vitest, nextJsPlugins, antiSlop, jsPlugins],
  ignorePatterns: [...(core.ignorePatterns ?? []), "**/CHANGELOG.md"],
  jsPlugins: jsPlugins.jsPlugins,
  rules: {
    // Apply this test-only rule through the override below.
    "sonarjs/no-empty-test-file": "off",
    // Conflicts with unicorn/no-useless-undefined over an effect's `return;`.
    "sonarjs/no-inconsistent-returns": "off",
    // The README's public API is the `import * as ComicViewer` namespace.
    "sonarjs/no-wildcard-import": "off",
  },
  overrides: [
    {
      files: ["**/*.{test,spec,cy,e2e}.{js,mjs,cjs,jsx,vue,ts,mts,cts,tsx}"],
      rules: {
        "sonarjs/no-empty-test-file": "error",
      },
    },
  ],
  settings: jsPluginSettings,
});
