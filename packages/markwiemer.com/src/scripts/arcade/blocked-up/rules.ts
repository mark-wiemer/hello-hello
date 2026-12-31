/** @file Blocked Up's board: where blocks sit, how far they slide, and when the heart block is out. */

/** Squares along each side of the board */
export const SIZE = 6;
/** Index of the heart block in every board */
export const HEART = 0;
/** Row the heart block slides along, counted from 0 */
export const EXIT_ROW = 2;
const HEART_LENGTH = 2;

export type Axis = "horizontal" | "vertical";

/** One block. It only ever changes `position`. */
export type Block = {
  axis: Axis;
  /** The row of a horizontal block, or the column of a vertical one */
  lane: number;
  length: number;
  /** The block's first column if horizontal, or first row if vertical */
  position: number;
};

/** Squares `block` covers, numbered across then down from the top left */
export function squaresOf({ axis, lane, length, position }: Block): number[] {
  return Array.from({ length }, (_, i) =>
    axis === "horizontal" ? lane * SIZE + position + i : (position + i) * SIZE + lane,
  );
}

/** The lowest and highest positions block `index` can slide to without passing through another */
export function slideRange(blocks: Block[], index: number): { min: number; max: number } {
  const block = blocks[index];
  const taken = new Set(blocks.flatMap((other, i) => (i === index ? [] : squaresOf(other))));
  const fits = (position: number) =>
    position >= 0 &&
    position + block.length <= SIZE &&
    squaresOf({ ...block, position }).every((square) => !taken.has(square));
  let min = block.position;
  let max = block.position;
  while (fits(min - 1)) min--;
  while (fits(max + 1)) max++;
  return { max, min };
}

/** True once the heart block touches the exit on the right */
export const isSolved = (blocks: Block[]) => blocks[HEART].position === SIZE - HEART_LENGTH;

const isInteger = (value: unknown, min: number, max: number) =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max;

/** True when the heart block is in its row and no block overlaps another or leaves the board */
export function isValidBoard(blocks: Block[]): boolean {
  const heart = blocks[HEART];
  if (!heart || heart.axis !== "horizontal") return false;
  if (heart.lane !== EXIT_ROW || heart.length !== HEART_LENGTH) return false;
  const inside = blocks.every(
    ({ axis, lane, length, position }) =>
      (axis === "horizontal" || axis === "vertical") &&
      isInteger(lane, 0, SIZE - 1) &&
      isInteger(length, 2, 3) &&
      isInteger(position, 0, SIZE - length),
  );
  if (!inside) return false;
  const squares = blocks.flatMap(squaresOf);
  return new Set(squares).size === squares.length;
}
