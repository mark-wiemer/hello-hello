/**
 * @file Contrast tests for the arcade's colors in `src/public/arcade-katherine/arcade.css`,
 * for every arcade style in light and dark themes.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { contrastRatio, parsePalette, type Palette } from "./theme";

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

  it("reads only colors with the given prefix", () => {
    const css = ":root { --arcade-muted-light: #555555; --bubble-gum-muted-light: #7a2e55; }";
    expect(parsePalette(css, "bubble-gum").light).toEqual({ muted: "#7a2e55" });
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

/** Arcade colors every style defines. */
const ARCADE_ROLES = [
  "cell-line",
  "conflict",
  "muted",
  "notice-background",
  "notice-border",
  "player-text",
  "related",
  "same-digit",
  "selected",
];

/** Site colors a style may replace, so the whole page takes on its look. */
const SITE_ROLES = ["body", "link", "text"];

/**
 * Checks one style's colors in one theme.
 * `colors` holds the arcade roles; `site` holds the body, link, and text colors under them.
 */
function describeContrast(colors: Palette, site: { body: string; link: string; text: string }) {
  const { body, link, text } = site;
  const cellBackgrounds = [body, colors.related, colors.selected, colors["same-digit"]];

  it.each([
    ["given digits", text],
    ["player digits", colors["player-text"]],
    ["conflicts", colors.conflict],
  ])("keeps %s at 4.5:1 or more on every cell background", (_label, color) => {
    for (const background of cellBackgrounds) {
      expect.soft(contrastRatio(color, background)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("keeps muted text readable", () => {
    expect(contrastRatio(colors.muted, body)).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps notice text readable", () => {
    expect(contrastRatio(text, colors["notice-background"])).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps the notice border visible", () => {
    expect(contrastRatio(colors["notice-border"], body)).toBeGreaterThanOrEqual(3);
  });

  it("keeps links readable", () => {
    expect(contrastRatio(link, body)).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps the focus outline visible on the selected cell", () => {
    expect(contrastRatio(link, colors.selected)).toBeGreaterThanOrEqual(3);
  });
}

const palette = parsePalette(arcadeCss);
const bubbleGum = parsePalette(arcadeCss, "bubble-gum");

describe.each(["light", "dark"] as const)("Default style, %s theme", (name) => {
  it("defines every arcade color", () => {
    expect(Object.keys(palette[name]).sort()).toEqual(ARCADE_ROLES);
  });

  describeContrast(palette[name], site[name]);
});

describe.each(["light", "dark"] as const)("Bubble Gum style, %s theme", (name) => {
  const colors = bubbleGum[name];

  it("defines every arcade and site color", () => {
    expect(Object.keys(colors).sort()).toEqual([...ARCADE_ROLES, ...SITE_ROLES].sort());
  });

  describeContrast(colors, { body: colors.body, link: colors.link, text: colors.text });
});
