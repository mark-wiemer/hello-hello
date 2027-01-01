/**
 * @file Paths of this site's pages. Code links to pages through these, so a typo fails type checking.
 * Every path ends in a slash because GitHub Pages redirects `/page` to `/page/`.
 */

const blog = "/blog/";
const software = "/software/";
const mocha = `${software}mocha/`;

/** Path of the blog post with this slug. */
export const blogPostPath = (slug: string) => `${blog}${slug}/`;

export const PATHS = {
  about: blogPostPath("who-am-i"),
  arcade: "/arcade-katherine/",
  armyCapture: "/army-capture-katherine/",
  blog,
  blockedUp: "/blocked-up-katherine/",
  fiveDice: "/five-dice-katherine/",
  games: "/games/",
  github: `${software}github/`,
  glossary: "/glossary/",
  home: "/",
  luanti: `${software}luanti/`,
  misc: "/misc/",
  mocha,
  mocha12: `${mocha}v12/`,
  packingParadise: "/packing-paradise-katherine/",
  resume: "/resume/",
  software,
  sudoku: "/sudoku-katherine/",
  todo: "/todo/",
} as const;
