/** @file Short links such as `/mocha`, used for both the redirects and the page that lists them. */
import { blogPostPath, PATHS } from "./paths.ts";

/**
 * Where each short link goes, by name.
 * Never change or remove a name; these are user-facing links.
 */
export const SHORT_LINKS = {
  about: PATHS.about,
  "ai-instructions":
    "https://github.com/mark-wiemer/hello-hello/blob/main/packages/markwiemer.com/docs/guidelines.md#ai-instructions",
  ahkpp: "https://ahkpp.com",
  luanti: PATHS.luanti,
  mocha: PATHS.mocha,
  mocha12: PATHS.mocha12,
};

/**
 * Short links that also work as `/s/<name>`. Don't add more, use `/<name>` from now on.
 * `/<name>` is cleaner and conflicts are very unlikely.
 */
const LEGACY_NAMES = ["about", "luanti", "mocha", "mocha12"] as const;

/** Every redirect on the site, from old or alternate path to destination. */
export const REDIRECTS: Record<string, string> = {
  ...Object.fromEntries(Object.entries(SHORT_LINKS).map(([name, to]) => [`/${name}`, to])),
  ...Object.fromEntries(LEGACY_NAMES.map((name) => [`/s/${name}`, SHORT_LINKS[name]])),
  "/blog/war-in-iran": blogPostPath("2026-war-in-iran"),
  "/yahtzee-katherine": PATHS.fiveDice,
};
