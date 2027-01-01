/** @file Tests for finding the files an arcade page needs offline. */
import { describe, expect, it } from "vitest";

import { PATHS } from "../paths";
import { ARCADE_PAGES, assetUrls, moduleImports, OFFLINE_PAGES } from "./offline";

describe("assetUrls", () => {
  it("finds same-site scripts, stylesheets, icons, and manifests", () => {
    const html = `
      <link rel="stylesheet" href="/styles.css">
      <link rel="manifest" href="/site.webmanifest">
      <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
      <script type="module" src="/_astro/sudoku.abc123.js"></script>
      <script src="https://example.com/tracker.js"></script>
      <a href="/blog">Blog</a>`;
    expect(assetUrls(html)).toEqual([
      "/styles.css",
      "/site.webmanifest",
      "/apple-touch-icon.png",
      "/_astro/sudoku.abc123.js",
    ]);
  });

  it("lists each file once", () => {
    expect(assetUrls('<script src="/a.js"></script><script src="/a.js"></script>')).toEqual([
      "/a.js",
    ]);
  });
});

it("covers the arcade home page and every game", () => {
  expect(ARCADE_PAGES).toEqual([
    PATHS.arcade,
    PATHS.packingParadise,
    PATHS.blockedUp,
    PATHS.armyCapture,
    PATHS.sudoku,
    PATHS.fiveDice,
  ]);
});

it("keeps the page where the installed app opens, plus the arcade", () => {
  expect(OFFLINE_PAGES).toEqual([PATHS.home, ...ARCADE_PAGES]);
});

describe("moduleImports", () => {
  it("resolves relative static imports against the module's own path", () => {
    const js =
      'import{c as G}from"./copy.Crw3J7cI.js";import"../other/side.js";import x from "https://cdn.example/a.js";';
    expect(moduleImports(js, "/_astro/page.js")).toEqual([
      "/_astro/copy.Crw3J7cI.js",
      "/other/side.js",
    ]);
  });
});
