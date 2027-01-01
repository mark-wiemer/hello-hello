/** @file Registry of games shown on the Katherine's Arcade home page. */
import { PATHS } from "../paths";
import { copy } from "./copy";

/** One game card on the arcade home page. */
export type ArcadeGame = {
  title: string;
  description: string;
  emoji: string;
  /** Short canonical URL at the site root, with a closing slash */
  href: string;
};

/** Games in display order, alphabetical by title. */
export const GAMES: ArcadeGame[] = [
  {
    description: copy.armyCapture.description,
    emoji: "🚩",
    href: PATHS.armyCapture,
    title: copy.armyCapture.title,
  },
  {
    description: copy.blockedUp.description,
    emoji: "🧱",
    href: PATHS.blockedUp,
    title: copy.blockedUp.title,
  },
  {
    description: copy.fiveDice.description,
    emoji: "🎲",
    href: PATHS.fiveDice,
    title: copy.fiveDice.title,
  },
  {
    description: copy.packingParadise.description,
    emoji: "🪨",
    href: PATHS.packingParadise,
    title: copy.packingParadise.title,
  },
  {
    description: copy.sudoku.description,
    emoji: "🧩",
    href: PATHS.sudoku,
    title: copy.sudoku.title,
  },
];
