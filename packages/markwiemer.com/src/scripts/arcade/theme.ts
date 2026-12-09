/**
 * @file Katherine's Arcade colors, checked for contrast by tests
 * and turned into CSS custom properties for the arcade pages.
 */

/** Light palette, also the default. */
const light = {
  background: "#fff8f3",
  surface: "#ffffff",
  text: "#2b1d24",
  muted: "#6b5560",
  accent: "#b8326a",
  accentText: "#ffffff",
  givenText: "#2b1d24",
  playerText: "#8a2452",
  gridLine: "#2b1d24",
  cellLine: "#d9c6ce",
  selected: "#f7c6da",
  related: "#fbe8ef",
  sameDigit: "#f2b3cc",
  conflict: "#9b1c22",
  noticeBackground: "#fff1c7",
  noticeBorder: "#8a6a00",
};

/** Dark palette, used when the site theme or system prefers dark. */
const dark: typeof light = {
  background: "#1c1418",
  surface: "#2a1f24",
  text: "#f6e9ef",
  muted: "#c3aab5",
  accent: "#f17aaa",
  accentText: "#1c1418",
  givenText: "#f6e9ef",
  playerText: "#f7a6c7",
  gridLine: "#f6e9ef",
  cellLine: "#5a4650",
  selected: "#6d2f4a",
  related: "#3a2a31",
  sameDigit: "#3f2d4f",
  conflict: "#ffb3b6",
  noticeBackground: "#3a3013",
  noticeBorder: "#d8b54a",
};

/** Every color role the arcade uses. */
export type Theme = typeof light;

/** Both palettes, keyed by name. */
export const themes = { light, dark };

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

/** `accentText` becomes `--arcade-accent-text`. */
export function cssVariableName(role: string): string {
  return `--arcade-${role.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
}

function declarations(theme: Theme): string {
  return Object.entries(theme)
    .map(([role, color]) => `${cssVariableName(role)}: ${color};`)
    .join(" ");
}

/**
 * CSS for both palettes. It follows the site's theme toggle (`data-theme` on `html`)
 * and falls back to the system preference, like `/styles.css` does.
 */
export function themeCss(): string {
  const darkDeclarations = declarations(dark);
  return [
    `:root { ${declarations(light)} }`,
    `:root[data-theme="dark"] { ${darkDeclarations} }`,
    `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { ${darkDeclarations} } }`,
  ].join("\n");
}
