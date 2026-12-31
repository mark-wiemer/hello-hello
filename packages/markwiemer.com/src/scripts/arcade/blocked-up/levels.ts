/**
 * @file Makes Blocked Up levels. A level's difficulty and number decide every random choice,
 * so "easy, level 4" is the same puzzle for everyone and nothing needs to be downloaded.
 */
import { createRng } from "../seeded-rng";
import type { Rng } from "../sudoku/sudoku";
import { EXIT_ROW, isValidBoard, SIZE, type Block } from "./rules";
import { explore } from "./solver";

/** Difficulties from easiest to hardest */
export const DIFFICULTIES = [
  "beginner",
  "easy",
  "medium",
  "tricky",
  "hard",
  "expert",
  "master",
  "grandmaster",
] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

/** Fewest moves a level of each difficulty needs, both ends included */
export const MOVE_RANGES: Record<Difficulty, { min: number; max: number }> = {
  beginner: { max: 4, min: 3 },
  easy: { max: 6, min: 5 },
  medium: { max: 9, min: 7 },
  tricky: { max: 12, min: 10 },
  hard: { max: 15, min: 13 },
  expert: { max: 19, min: 16 },
  master: { max: 23, min: 20 },
  grandmaster: { max: 50, min: 24 },
};

/** Blocks each difficulty starts with, so easier boards look calmer */
const BLOCK_COUNTS: Record<Difficulty, number> = {
  beginner: 6,
  easy: 8,
  medium: 9,
  tricky: 10,
  hard: 11,
  expert: 11,
  master: 11,
  grandmaster: 11,
};

/** Most blocks on a board, so there's always room to move */
const MOST_BLOCKS = 14;
/** Changes in a row that don't make a board harder before starting from a new one */
const PATIENCE = 60;

/** A board to solve, and the fewest moves that solve it. */
export type Puzzle = { blocks: Block[]; fewest: number };

const below = (max: number, rng: Rng) => Math.floor(rng() * max);

/** Adds a random block, or returns `blocks` when the random spot is taken */
function addBlock(blocks: Block[], rng: Rng): Block[] {
  const axis = rng() < 0.5 ? "horizontal" : "vertical";
  const length = rng() < 0.7 ? 2 : 3;
  const lane = below(SIZE, rng);
  const position = below(SIZE - length + 1, rng);
  // Another horizontal block in the exit row could never get out of the way
  if (axis === "horizontal" && lane === EXIT_ROW) return blocks;
  const next = [...blocks, { axis, lane, length, position } satisfies Block];
  return isValidBoard(next) ? next : blocks;
}

function randomBoard(count: number, rng: Rng): Block[] {
  let blocks: Block[] = [{ axis: "horizontal", lane: EXIT_ROW, length: 2, position: 0 }];
  // A crowded board may have no room left, so stop trying eventually
  for (let tries = 0; blocks.length < count && tries < 200; tries++) blocks = addBlock(blocks, rng);
  return blocks;
}

const moveTo = (blocks: Block[], positions: number[]) =>
  blocks.map((block, i) => ({ ...block, position: positions[i] }));

/** Removes a random block other than the heart, adds one or two, or both */
function changeBoard(blocks: Block[], rng: Rng): Block[] {
  let next = blocks;
  if (blocks.length >= MOST_BLOCKS || rng() < 0.7) {
    const removed = 1 + below(blocks.length - 1, rng);
    next = blocks.filter((_, i) => i !== removed);
  }
  const target = Math.min(MOST_BLOCKS, next.length + 1 + below(2, rng));
  for (let tries = 0; next.length < target && tries < 20; tries++) next = addBlock(next, rng);
  return next;
}

/**
 * Explores `blocks` and slides them into their hardest arrangement.
 * Returns null if there are too many arrangements to explore.
 */
function harden(blocks: Block[]) {
  const exploration = explore(blocks);
  if (!exploration) return null;
  const { distances, positionsOf } = exploration;
  const fewest = Math.max(...distances);
  const positions = positionsOf(distances.indexOf(fewest));
  return { blocks: moveTo(blocks, positions), exploration, fewest };
}

/**
 * Searches for a level, yielding after each board it tries so a page can stay responsive.
 * It changes a random board bit by bit, keeping changes that make it at least as hard,
 * until some arrangement needs the right number of moves.
 */
export function* searchLevel(difficulty: Difficulty, number: number): Generator<void, Puzzle> {
  const { max, min } = MOVE_RANGES[difficulty];
  // Spread seeds apart so no two levels share one
  const rng = createRng(number * DIFFICULTIES.length + DIFFICULTIES.indexOf(difficulty));
  for (;;) {
    let best = harden(randomBoard(BLOCK_COUNTS[difficulty], rng));
    for (let stale = 0; best && best.fewest < min && stale < PATIENCE; stale++) {
      yield;
      const next = harden(changeBoard(best.blocks, rng));
      if (!next || next.fewest < best.fewest) continue;
      if (next.fewest > best.fewest) stale = 0;
      best = next;
    }
    yield;
    if (!best || best.fewest < min) continue;
    const { blocks, exploration } = best;
    const fewest = Math.min(best.fewest, max);
    const choices = [...exploration.distances.keys()].filter(
      (n) => exploration.distances[n] === fewest,
    );
    const positions = exploration.positionsOf(choices[below(choices.length, rng)]);
    return { blocks: moveTo(blocks, positions), fewest };
  }
}

/** Makes a level in one go. */
export function createLevel(difficulty: Difficulty, number: number): Puzzle {
  const search = searchLevel(difficulty, number);
  let step = search.next();
  while (!step.done) step = search.next();
  return step.value;
}
