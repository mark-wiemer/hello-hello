/** @file Contrast and CSS output tests for the arcade palettes. */
import { describe, expect, it } from "vitest";
import { contrastRatio, cssVariableName, themeCss, themes } from "./theme";

describe("contrastRatio", () => {
  it("matches known WCAG values", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 0);
    expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.48, 1);
  });
});

describe.each(Object.entries(themes))("%s theme", (_name, theme) => {
  const cellBackgrounds = [theme.surface, theme.related, theme.selected, theme.sameDigit];

  it.each(["givenText", "playerText", "conflict"] as const)(
    "keeps %s at 4.5:1 or more on every cell background",
    (key) => {
      for (const background of cellBackgrounds) {
        expect(contrastRatio(theme[key], background)).toBeGreaterThanOrEqual(4.5);
      }
    },
  );

  it("keeps muted text and button text readable", () => {
    expect(contrastRatio(theme.muted, theme.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(theme.muted, theme.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(theme.accentText, theme.accent)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(theme.accent, theme.background)).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps the notice readable and its border visible", () => {
    expect(contrastRatio(theme.text, theme.noticeBackground)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(theme.noticeBorder, theme.background)).toBeGreaterThanOrEqual(3);
  });

  it("keeps box lines visible at 3:1 or more", () => {
    expect(contrastRatio(theme.gridLine, theme.surface)).toBeGreaterThanOrEqual(3);
  });
});

describe("themeCss", () => {
  it("names variables in kebab case", () => {
    expect(cssVariableName("accentText")).toBe("--arcade-accent-text");
  });

  it("declares every role for light, dark and the system dark preference", () => {
    const css = themeCss();
    expect(css).toContain(`--arcade-accent-text: ${themes.light.accentText};`);
    expect(css).toContain(
      `:root[data-theme="dark"] { --arcade-background: ${themes.dark.background};`,
    );
    expect(css).toContain(`@media (prefers-color-scheme: dark)`);
  });
});
