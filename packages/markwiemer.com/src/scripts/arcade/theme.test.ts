/** @file Contrast tests for the arcade's colors in `src/public/arcade-katherine/arcade.css`. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { contrastRatio, parsePalette } from "./theme";

const arcadeCss = readFileSync(
  new URL("../../public/arcade-katherine/arcade.css", import.meta.url),
  "utf8",
);
const siteCss = readFileSync(new URL("../../public/styles.css", import.meta.url), "utf8");

/** The site's own colors from `styles.css`, as hex, for each theme. */
const site = {
  dark: { body: "#000000", link: "#00a2ae", text: "#dcdcdc" },
  light: { body: "#ffffff", link: "#097383", text: "#000000" },
};

describe("contrastRatio", () => {
  it("matches known WCAG values", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 0);
    expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.48, 1);
  });
});

describe("parsePalette", () => {
  it("reads light and dark values for each arcade color", () => {
    const css = ":root { --arcade-muted-light: #555555; --arcade-muted-dark: #B0B0B0; }";
    expect(parsePalette(css)).toEqual({ dark: { muted: "#b0b0b0" }, light: { muted: "#555555" } });
  });
});

it("still matches the site colors this test assumes", () => {
  for (const declaration of [
    "--color-body-dark: black;",
    "--color-body-light: white;",
    "--color-link-primary-dark: rgb(0, 162, 174);",
    "--color-link-primary-light: rgb(9 115 131);",
    "--color-text-primary-dark: gainsboro;",
    "--color-text-primary-light: black;",
  ]) {
    expect(siteCss).toContain(declaration);
  }
});

const palette = parsePalette(arcadeCss);

describe.each(["light", "dark"] as const)("%s theme", (name) => {
  const colors = palette[name];
  const { body, link, text } = site[name];
  const cellBackgrounds = [body, colors.related, colors.selected, colors["same-digit"]];

  it("defines every arcade color", () => {
    expect(Object.keys(colors).sort()).toEqual([
      "cell-line",
      "conflict",
      "muted",
      "notice-background",
      "notice-border",
      "player-text",
      "related",
      "same-digit",
      "selected",
    ]);
  });

  it.each([
    ["given digits", text],
    ["player digits", colors["player-text"]],
    ["conflicts", colors.conflict],
  ])("keeps %s at 4.5:1 or more on every cell background", (_label, color) => {
    for (const background of cellBackgrounds) {
      expect(contrastRatio(color, background)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("keeps muted text and the notice readable", () => {
    expect(contrastRatio(colors.muted, body)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(text, colors["notice-background"])).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors["notice-border"], body)).toBeGreaterThanOrEqual(3);
  });

  it("keeps the focus outline visible on the selected cell", () => {
    expect(contrastRatio(link, colors.selected)).toBeGreaterThanOrEqual(3);
  });
});
