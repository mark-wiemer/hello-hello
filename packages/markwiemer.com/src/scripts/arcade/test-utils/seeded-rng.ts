/**
 * @file Seeded random numbers for tests only.
 * Math.random can't be seeded, so tests use this to get the same puzzles and dice every run.
 * The game itself uses Math.random.
 */
import type { Rng } from "../sudoku/sudoku";

/** Seeded pseudo-random number generator (mulberry32), returns floats in [0, 1). */
export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
