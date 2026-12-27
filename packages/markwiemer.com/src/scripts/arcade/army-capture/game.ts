/** @file Army Capture game state and reducer: setup, turns, battles and the winner. */
import {
  army,
  battle,
  canMove,
  moveTargets,
  otherSide,
  SIZE,
  type Board,
  type Kind,
  type Side,
} from "./rules";

export type Mode = "players" | "robot";
type Move = { from: number; to: number };

export type GameState = {
  mode: Mode;
  phase: "setup" | "play" | "over";
  board: Board;
  turn: Side;
  /** Null until the game ends, and after a draw */
  winner: Side | null;
  /** Each side's latest two moves, oldest first, for the back-and-forth rule */
  recent: Record<Side, Move[]>;
  /** The latest attack, shown to both players */
  lastBattle: { attacker: Kind; defender: Kind; side: Side } | null;
  /** Number of moves made */
  moveCount: number;
  seed: number;
};

export type GameAction =
  | { type: "swap"; from: number; to: number }
  | { type: "ready" }
  | ({ type: "move" } & Move);

/** A small seeded random number generator (mulberry32), so games can be replayed in tests */
export function random(seed: number): () => number {
  let value = seed;
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let mixed = Math.imul(value ^ (value >>> 15), 1 | value);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: T[], next: () => number): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/**
 * A random army as four rows, front row first. The flag starts in the back row
 * with bombs beside and in front of it.
 */
function deploy(next: () => number): Kind[] {
  const flag = 30 + Math.floor(next() * SIZE);
  const guards = [flag - SIZE, flag - 1, flag + 1].filter(
    (i) => i < 40 && Math.floor(i / SIZE) >= Math.floor((flag - SIZE) / SIZE),
  );
  const rest = army().filter((kind) => kind !== "flag");
  guards.forEach(() => rest.splice(rest.indexOf("bomb"), 1));
  shuffle(rest, next);
  return Array.from({ length: 40 }, (_, i) => {
    if (i === flag) return "flag";
    return guards.includes(i) ? "bomb" : rest.pop()!;
  });
}

export function newGameState(mode: Mode, seed: number): GameState {
  const next = random(seed);
  const piece = (side: Side) => (kind: Kind) => ({ kind, revealed: false, side });
  const blue = deploy(next).map(piece("blue")).reverse();
  const red = deploy(next).map(piece("red"));
  return {
    board: [...blue, ...Array<null>(20).fill(null), ...red],
    lastBattle: null,
    mode,
    moveCount: 0,
    phase: "setup",
    recent: { blue: [], red: [] },
    seed,
    turn: "red",
    winner: null,
  };
}

/** True when this move would be the third trip in a row between the same two squares */
function isRepeat([first, second]: Move[], { from, to }: Move): boolean {
  if (!second) return false;
  return first.from === from && first.to === to && second.from === to && second.to === from;
}

/** Squares the current player may move the piece on `from` to */
export function legalTargets(state: GameState, from: number): number[] {
  if (state.phase !== "play" || state.board[from]?.side !== state.turn) return [];
  return moveTargets(state.board, from).filter(
    (to) => !isRepeat(state.recent[state.turn], { from, to }),
  );
}

export const isRobotTurn = (state: GameState) =>
  state.mode === "robot" && state.phase === "play" && state.turn === "blue";

const hasLegalMove = (state: GameState) =>
  canMove(state.board, state.turn) &&
  state.board.some((_, i) => legalTargets(state, i).length > 0);

function move(state: GameState, { from, to }: Move): GameState {
  if (!legalTargets(state, from).includes(to)) return state;
  const side = state.turn;
  const attacker = state.board[from]!;
  const defender = state.board[to];
  const board = [...state.board];
  board[from] = null;
  if (!defender) board[to] = attacker;
  else {
    const result = battle(attacker.kind, defender.kind);
    if (result === "neither") board[to] = null;
    else board[to] = { ...(result === "attacker" ? attacker : defender), revealed: true };
  }
  const next: GameState = {
    ...state,
    board,
    lastBattle: defender ? { attacker: attacker.kind, defender: defender.kind, side } : null,
    moveCount: state.moveCount + 1,
    recent: { ...state.recent, [side]: [...state.recent[side], { from, to }].slice(-2) },
    turn: otherSide(side),
  };
  if (defender?.kind === "flag") return { ...next, phase: "over", winner: side };
  if (hasLegalMove(next)) return next;
  return { ...next, phase: "over", winner: canMove(board, side) ? side : null };
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  if (action.type === "move") return move(state, action);
  if (state.phase !== "setup") return state;
  if (action.type === "ready") {
    if (state.mode === "players" && state.turn === "red") return { ...state, turn: "blue" };
    return { ...state, phase: "play", turn: "red" };
  }
  const { from, to } = action;
  const first = state.board[from];
  const second = state.board[to];
  if (from === to || first?.side !== state.turn || second?.side !== state.turn) return state;
  const board = [...state.board];
  [board[from], board[to]] = [second, first];
  return { ...state, board };
}
