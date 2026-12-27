/** @file The robot opponent. It sees only its own pieces and pieces a battle has revealed. */
import { legalTargets, random, type GameAction, type GameState } from "./game";
import { battle, otherSide, RANKS, SIZE, type Piece } from "./stratego";

const distance = (a: number, b: number) =>
  Math.abs(Math.floor(a / SIZE) - Math.floor(b / SIZE)) + Math.abs((a % SIZE) - (b % SIZE));

/** How good one move looks. Higher is better. */
function score(state: GameState, from: number, to: number): number {
  const piece = state.board[from]!;
  const target = state.board[to];
  const enemy = otherSide(piece.side);
  // Valuable pieces are worth more, so the robot risks them less
  const value = (p: Piece) => (p.kind === "miner" ? 6 : RANKS[p.kind]);
  if (target?.revealed) {
    const result = battle(piece.kind, target.kind);
    if (result === "attacker") return 100 + value(target);
    if (result === "defender") return -100 - value(piece);
    return value(target) - value(piece);
  }
  if (target) return 12 - 3 * value(piece);
  const enemies = state.board.flatMap((p, i) => (p?.side === enemy ? [i] : []));
  const nearest = (square: number) => Math.min(...enemies.map((i) => distance(square, i)));
  const danger = state.board.some(
    (p, i) =>
      p?.side === enemy &&
      p.revealed &&
      distance(i, to) === 1 &&
      battle(p.kind, piece.kind) === "attacker",
  );
  return 4 * (nearest(from) - nearest(to)) - (danger ? 4 * value(piece) : 0);
}

/** The robot's move for the current turn */
export function robotAction(state: GameState): GameAction {
  const next = random(state.seed + state.moveCount);
  let best = { from: 0, score: -Infinity, to: 0 };
  state.board.forEach((_, from) => {
    for (const to of legalTargets(state, from)) {
      // The random part breaks ties and keeps games from looking alike
      const total = score(state, from, to) + next() * 8;
      if (total > best.score) best = { from, score: total, to };
    }
  });
  return { from: best.from, to: best.to, type: "move" };
}
