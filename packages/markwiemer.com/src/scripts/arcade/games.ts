/** @file Registry of games shown on the Katherine's Arcade home page. */
import { PATHS } from "../paths";
import { copy } from "./copy";

/** One game card on the arcade home page. */
export type ArcadeGame = {
  title: string;
  description: string;
  /** Shown on the game's card and as its tab icon */
  emoji: string;
  /** Short canonical URL at the site root, with a closing slash */
  href: string;
};

/** Tab icon of the arcade home page */
export const ARCADE_EMOJI = "🕹️";

/** Games in display order. */
export const GAMES: ArcadeGame[] = [
  {
    description: copy.blockedUp.description,
    emoji: "🧱",
    href: PATHS.blockedUp,
    title: copy.blockedUp.title,
  },
  {
    description: copy.armyCapture.description,
    emoji: "🚩",
    href: PATHS.armyCapture,
    title: copy.armyCapture.title,
  },
  {
    description: copy.sudoku.description,
    emoji: "🧩",
    href: PATHS.sudoku,
    title: copy.sudoku.title,
  },
  {
    description: copy.fiveDice.description,
    emoji: "🎲",
    href: PATHS.fiveDice,
    title: copy.fiveDice.title,
  },
];
