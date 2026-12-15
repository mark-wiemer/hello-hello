/**
 * @file Arcade styles: the look Katherine's Arcade wears on top of the site's light or dark theme.
 * `ArcadeLayout.astro` applies the saved style before paint;
 * `src/public/arcade-katherine/arcade.css` holds each style's colors.
 */
import { STORE_PREFIX, type KeyValueStore } from "./store";

/** Every arcade style, in the order the style picker lists them. */
export const ARCADE_STYLES = ["default", "bubble-gum"] as const;

/** One arcade style, e.g. `bubble-gum`; also the value of `data-arcade-style` on the page. */
export type ArcadeStyle = (typeof ARCADE_STYLES)[number];

/** The style used when nothing valid is saved: the site's own colors. */
export const DEFAULT_STYLE: ArcadeStyle = "default";

/** Storage key for the style, saved as plain text so an inline script can read it before paint. */
export const STYLE_KEY = `${STORE_PREFIX}style/v1`;

/** The style named by `raw`, or Default for anything unknown. */
export function parseStyle(raw: string | null): ArcadeStyle {
  return ARCADE_STYLES.find((style) => style === raw) ?? DEFAULT_STYLE;
}

/** Saves the style. */
export function saveStyle(style: ArcadeStyle, store: KeyValueStore): void {
  store.setItem(STYLE_KEY, style);
}

/** Loads the saved style, or Default when none is saved or storage is blocked. */
export function loadStyle(store: KeyValueStore): ArcadeStyle {
  try {
    return parseStyle(store.getItem(STYLE_KEY));
  } catch {
    return DEFAULT_STYLE;
  }
}
