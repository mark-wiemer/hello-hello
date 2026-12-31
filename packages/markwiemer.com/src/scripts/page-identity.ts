/** @file What a browser tab shows for a page: its title and icon. */

/** The site's name, which ends most tab titles and is the whole title of the home page */
export const SITE_NAME = "markwiemer.com";

/** A page's tab title, e.g. `Blog - markwiemer.com`. `section` replaces the site name. */
export const tabTitle = (pageTitle: string, section = SITE_NAME) =>
  pageTitle === section ? section : `${pageTitle} - ${section}`;

/** An icon address that draws `emoji`, with no file to download */
export const emojiIcon = (emoji: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text x="50%" y="50%" dominant-baseline="central" text-anchor="middle" font-size="84">${emoji}</text></svg>`,
  )}`;
