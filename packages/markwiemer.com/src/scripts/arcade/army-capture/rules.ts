/** @file Pure Army Capture rules: pieces, the board, movement and battles. */

export type Side = "red" | "blue";
export type Kind =
  | "bomb"
  | "marshal"
  | "general"
  | "colonel"
  | "major"
  | "captain"
  | "lieutenant"
  | "sergeant"
  | "miner"
  | "scout"
  | "spy"
  | "flag";
export type Piece = { kind: Kind; side: Side; revealed: boolean };
/** 100 squares, row by row from blue's back row (top) to red's back row (bottom) */
export type Board = (Piece | null)[];

export const SIZE = 10;
/** Squares no piece may enter or cross */
export const LAKES = [42, 43, 46, 47, 52, 53, 56, 57];

/** Higher rank wins a battle. Bombs and flags have no rank. */
export const RANKS: Record<Kind, number> = {
  bomb: 0,
  captain: 6,
  colonel: 8,
  flag: 0,
  general: 9,
  lieutenant: 5,
  major: 7,
  marshal: 10,
  miner: 3,
  scout: 2,
  sergeant: 4,
  spy: 1,
};

/** How many of each piece one side has */
export const COUNTS: Record<Kind, number> = {
  bomb: 6,
  captain: 4,
  colonel: 2,
  flag: 1,
  general: 1,
  lieutenant: 4,
  major: 3,
  marshal: 1,
  miner: 5,
  scout: 8,
  sergeant: 4,
  spy: 1,
};

export const KINDS = Object.keys(COUNTS) as Kind[];

/** One side's 40 pieces */
export function army(): Kind[] {
  return KINDS.flatMap((kind) => Array<Kind>(COUNTS[kind]).fill(kind));
}

export const otherSide = (side: Side): Side => (side === "red" ? "blue" : "red");
export const canEverMove = (kind: Kind) => kind !== "bomb" && kind !== "flag";

/** Squares the piece on `from` may move to or attack */
export function moveTargets(board: Board, from: number): number[] {
  const piece = board[from];
  if (!piece || !canEverMove(piece.kind)) return [];
  const targets: number[] = [];
  for (const [rowStep, columnStep] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ]) {
    let row = Math.floor(from / SIZE);
    let column = from % SIZE;
    do {
      row += rowStep;
      column += columnStep;
      const square = row * SIZE + column;
      if (row < 0 || row >= SIZE || column < 0 || column >= SIZE || LAKES.includes(square)) break;
      const other = board[square];
      if (other?.side !== piece.side) targets.push(square);
      if (other) break;
    } while (piece.kind === "scout");
  }
  return targets;
}

export function canMove(board: Board, side: Side): boolean {
  return board.some((piece, i) => piece?.side === side && moveTargets(board, i).length > 0);
}

/** Which piece survives an attack. Equal ranks remove both. */
export function battle(attacker: Kind, defender: Kind): "attacker" | "defender" | "neither" {
  if (defender === "flag") return "attacker";
  if (defender === "bomb") return attacker === "miner" ? "attacker" : "defender";
  if (attacker === "spy" && defender === "marshal") return "attacker";
  const difference = RANKS[attacker] - RANKS[defender];
  if (difference === 0) return "neither";
  return difference > 0 ? "attacker" : "defender";
}
