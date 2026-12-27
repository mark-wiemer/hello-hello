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
  {
    title: "Grid Pattern - ARIA Authoring Practices Guide - W3C",
    url: "https://www.w3.org/WAI/ARIA/apg/patterns/grid/",
    usedFor: "The Sudoku board's grid roles and roving tabindex.",
  },
  {
    title: "Can Sudoku be accessible? - Guy Barker for LinkedIn",
    url: "https://www.linkedin.com/pulse/can-sudoku-accessible-guy-barker",
    usedFor: "Sudoku cells read the value first, then box, row, and column.",
  },
  {
    title: "An Accessible Sudoku: What do players think? - Guy Barker for LinkedIn",
    url: "https://www.linkedin.com/pulse/accessible-sudoku-what-do-players-think-guy-barker",
    usedFor: "Feedback from screen reader players on announcements and navigation.",
  },
  {
    title: "Blindfold Sudoku - AppleVis",
    url: "https://www.applevis.com/apps/ios/games/blindfold-sudoku",
    usedFor: "How another accessible Sudoku app exposes row, column, and box.",
  },
  {
    title: "Yahtzee instructions - Hasbro",
    url: "https://instructions.hasbro.com/en-us/instruction/yahtzee-dice-game",
    usedFor: "Yahtzee scoring, bonuses and the joker rule.",
  },
  {
    title: "Stratego - Wikipedia",
    url: "https://en.wikipedia.org/wiki/Stratego",
    usedFor: "Stratego pieces and movement rules.",
  },
];
