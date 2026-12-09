/** @file Sources Katherine's Arcade builds on, shown on the arcade home page. */

/** One cited source. */
export type Credit = {
  /** Citation in `title - author for publication` form */
  title: string;
  url: string;
  /** What the arcade takes from this source */
  usedFor: string;
};

/** Sources the arcade builds on, in display order. */
export const CREDITS: Credit[] = [
  {
    title: "Web Content Accessibility Guidelines (WCAG) 2.2 - W3C",
    url: "https://www.w3.org/TR/WCAG22/",
    usedFor: "Text contrast and touch target sizes.",
  },
];
