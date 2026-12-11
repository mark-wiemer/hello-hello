/**
 * @file Reads each arcade style's colors from its CSS file and checks their contrast,
 * so tests can hold `src/public/arcade-katherine/arcade.css` to WCAG ratios.
 */

/** Arcade colors by role, e.g. `{ muted: "#555555" }`, for one style and theme. */
export type Palette = Record<string, string>;

/**
 * Light and dark colors declared in `css` as `--<prefix>-<role>-<light|dark>: #rrggbb`,
 * with hex in lower case. The prefix picks the style: `arcade` for Default, `bubble-gum` for Bubble Gum.
 */
export function parsePalette(css: string, prefix = "arcade"): { light: Palette; dark: Palette } {
  /**
   * Matches `--<prefix>-<role>-<light|dark>: #rrggbb`.
   * Group 1 is the role, group 2 the theme and group 3 the six hex digits.
   * Prefixes are plain lowercase words and hyphens, so they need no escaping.
   */
  const pattern = new RegExp(`--${prefix}-([a-z-]+)-(light|dark):\\s*#([0-9a-f]{6})\\b`, "gi");
  const palette = { dark: {} as Palette, light: {} as Palette };
  for (const [, role, theme, hex] of css.matchAll(pattern)) {
    palette[theme.toLowerCase() as "light" | "dark"][role] = `#${hex.toLowerCase()}`;
  }
  return palette;
}

/** WCAG 2 relative luminance of a `#rrggbb` color. */
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2 contrast ratio between two `#rrggbb` colors. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
