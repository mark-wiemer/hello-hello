/** @file Tests that user-facing redirects keep working. Paths are spelled out so a changed constant fails. */
import { expect, it } from "vitest";

import { REDIRECTS } from "./short-links";

it("keeps every published redirect", () => {
  expect(REDIRECTS).toEqual({
    "/about": "/blog/who-am-i/",
    "/ai-instructions":
      "https://github.com/mark-wiemer/hello-hello/blob/main/packages/markwiemer.com/docs/guidelines.md#ai-instructions",
    "/ahkpp": "https://ahkpp.com",
    "/blog/war-in-iran": "/blog/2026-war-in-iran/",
    "/luanti": "/software/luanti/",
    "/mocha": "/software/mocha/",
    "/mocha12": "/software/mocha/v12/",
    "/s/about": "/blog/who-am-i/",
    "/s/luanti": "/software/luanti/",
    "/s/mocha": "/software/mocha/",
    "/s/mocha12": "/software/mocha/v12/",
    "/yahtzee-katherine": "/five-dice-katherine/",
  });
});
