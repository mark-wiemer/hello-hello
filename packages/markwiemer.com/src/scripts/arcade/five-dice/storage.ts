/** @file Saves and loads the Five Dice game in progress, rejecting corrupt data. */
import { STORE_PREFIX, type KeyValueStore } from "../store";
import { MAX_PLAYERS, type GameState } from "./game";
import { CATEGORIES, DICE_COUNT, type ScoreCard } from "./scoring";

/** Storage key for the Five Dice game in progress. */
export const FIVE_DICE_KEY = `${STORE_PREFIX}five-dice/v1`;
/** Where the game was saved before it was renamed to Five Dice. */
const OLD_KEY = `${STORE_PREFIX}yahtzee/v1`;

/** Renames the score card fields that older saves use. */
const renameFields = (raw: string) =>
  raw
    .replaceAll('"yahtzee":', '"fiveOfAKind":')
    .replaceAll('"yahtzeeBonus":', '"fiveOfAKindBonus":');

const isCount = (value: unknown, max = Number.MAX_SAFE_INTEGER) =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) <= max;

function isGameState(value: unknown): value is GameState {
  const state = value as GameState;
  const { cards, dice, held } = state;
  return (
    ["players", "robot"].includes(state.mode) &&
    Array.isArray(cards) &&
    cards.length >= 1 &&
    cards.length <= MAX_PLAYERS &&
    (state.mode !== "robot" || cards.length === 2) &&
    cards.every(
      (card) =>
        isCount(card.fiveOfAKindBonus) &&
        Object.entries(card.scores).every(
          ([category, points]) => (CATEGORIES as string[]).includes(category) && isCount(points),
        ),
    ) &&
    cards.every((card) => isCount(card.superBonus)) &&
    Array.isArray(state.names) &&
    state.names.every((name) => typeof name === "string") &&
    typeof state.superRule === "boolean" &&
    (state.superDie === null || isCount(state.superDie - 1, 5)) &&
    isCount(state.turn, cards.length - 1) &&
    dice.length === DICE_COUNT &&
    dice.every((die) => isCount(die - 1, 5)) &&
    held.length === DICE_COUNT &&
    held.every((keep) => typeof keep === "boolean") &&
    typeof state.bankRule === "boolean" &&
    cards.every((card) => isCount(card.bank)) &&
    isCount(state.rolls, 3 + cards[state.turn].bank) &&
    isCount(state.rollCount) &&
    Number.isInteger(state.seed)
  );
}

export function saveGame(state: GameState, store: KeyValueStore): void {
  store.setItem(FIVE_DICE_KEY, JSON.stringify(state));
}

/** Fills in fields that games saved by earlier versions don't have. */
type SavedGame = Omit<Partial<GameState>, "cards"> & { cards?: Partial<ScoreCard>[] };

function upgrade(saved: SavedGame | null) {
  if (!saved || !Array.isArray(saved.cards)) return saved;
  return {
    bankRule: false,
    names: [],
    superDie: null,
    superRule: false,
    ...saved,
    cards: saved.cards.map((card) => ({ bank: 0, superBonus: 0, ...card })),
  };
}

/** Loads the saved game, or null when nothing valid is saved. */
export function loadGame(store: KeyValueStore): GameState | null {
  try {
    const parsed: unknown = upgrade(
      JSON.parse(store.getItem(FIVE_DICE_KEY) ?? renameFields(store.getItem(OLD_KEY) ?? "null")),
    );
    return isGameState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
