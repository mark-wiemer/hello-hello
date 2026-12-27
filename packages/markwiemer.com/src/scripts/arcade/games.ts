/** @file Registry of games shown on the Katherine's Arcade home page. */
import { copy } from "./copy";

/** One game card on the arcade home page. */
export type ArcadeGame = {
  title: string;
  description: string;
  emoji: string;
  /** Short canonical URL at the site root */
  href: string;
};

/** Games in display order. */
export const GAMES: ArcadeGame[] = [
  {
    description: copy.armyCapture.description,
    emoji: "🚩",
    href: "/army-capture-katherine",
    title: copy.armyCapture.title,
  },
  {
    description: copy.sudoku.description,
    emoji: "🧩",
    href: "/sudoku-katherine",
    title: copy.sudoku.title,
  },
  {
    description: copy.fiveDice.description,
    emoji: "🎲",
    href: "/five-dice-katherine",
    title: copy.fiveDice.title,
  },
];
