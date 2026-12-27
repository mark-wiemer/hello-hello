/**
 * @file Runs the Army Capture page: mode chooser, board, pass-the-device screen, robot turns,
 * saved game and activity log. Game rules live in `../army-capture/`.
 */
import { copy } from "../copy";
import { browserStore } from "../store";
import {
  gameReducer,
  isRobotTurn,
  legalTargets,
  newGameState,
  type GameAction,
  type GameState,
  type Mode,
} from "../army-capture/game";
import { battleText, squareName, armyCaptureLog } from "../army-capture/log";
import { robotAction } from "../army-capture/robot";
import { loadGame, saveGame } from "../army-capture/storage";
import { LAKES, RANKS, SIZE, type Kind, type Side } from "../army-capture/rules";
import { requireElement } from "./dom";
import { createSession, type GameSession } from "./session";

const text = copy.armyCapture;
const store = browserStore();
/** Pause before the robot moves, so a person can follow along */
const ROBOT_DELAY_MS = 600;
/** Short marks that fit on a phone-sized square */
const MARKS: Partial<Record<Kind, string>> = { bomb: "💣", flag: "🚩", spy: "S" };

const app = requireElement<HTMLDivElement>("#army-capture-app");
const loading = requireElement<HTMLParagraphElement>("[data-arcade-loading]");
const chooser = requireElement<HTMLElement>("#army-capture-chooser");
const resumeButton = requireElement<HTMLButtonElement>("#army-capture-resume");
const play = requireElement<HTMLElement>("#army-capture-play");
const status = requireElement<HTMLParagraphElement>("#army-capture-status");
const battleLine = requireElement<HTMLParagraphElement>("#army-capture-battle");
const handoff = requireElement<HTMLElement>("#army-capture-handoff");
const handoffText = requireElement<HTMLParagraphElement>("#army-capture-handoff-text");
const showButton = requireElement<HTMLButtonElement>("#army-capture-show");
const boardElement = requireElement<HTMLDivElement>("#army-capture-board");
const readyButton = requireElement<HTMLButtonElement>("#army-capture-ready");
const newGameButton = requireElement<HTMLButtonElement>("#army-capture-new");
const panel = requireElement<HTMLElement>("[data-activity-panel]");

let session: GameSession<GameState, GameAction> | null = null;
let robotTimer: number | undefined;
/** The picked piece's square */
let selected: number | null = null;
/** The square that holds the board's tab stop */
let focused = 90;
/** The side allowed to see its pieces in a 2 player game, or null behind the handoff screen */
let viewer: Side | null = null;

/** Squares in screen order, so the person looking sits at the bottom */
let order: number[] = [];
const cells: HTMLButtonElement[] = Array.from({ length: SIZE * SIZE }, () => {
  const cell = document.createElement("button");
  cell.type = "button";
  cell.setAttribute("role", "gridcell");
  return cell;
});
const rows = Array.from({ length: SIZE }, () => {
  const row = document.createElement("div");
  row.setAttribute("role", "row");
  boardElement.append(row);
  return row;
});

function arrange(flipped: boolean) {
  const next = cells.map((_, i) => (flipped ? SIZE * SIZE - 1 - i : i));
  if (next[0] === order[0]) return;
  order = next;
  next.forEach((square, position) => rows[Math.floor(position / SIZE)].append(cells[square]));
  focused = next[SIZE * (SIZE - 1)];
}

/** The side whose pieces show face up */
const viewingSide = (state: GameState): Side => (state.mode === "robot" ? "red" : state.turn);

function statusText(state: GameState): string {
  if (state.phase === "over") {
    return state.winner ? text.status.over(text.sides[state.winner]) : text.status.draw;
  }
  const side = text.sides[state.turn];
  return state.phase === "setup" ? text.status.setup(side) : text.status.turn(side);
}

function render(state: GameState) {
  const side = viewingSide(state);
  const covered = state.mode === "players" && state.phase !== "over" && viewer !== side;
  arrange(side === "blue");
  if (covered) selected = null;
  handoff.hidden = !covered;
  handoffText.textContent = text.handoff(text.sides[side]);
  boardElement.hidden = covered;
  status.textContent = statusText(state);
  battleLine.textContent = battleText(state);
  readyButton.hidden = state.phase !== "setup" || covered;
  const targets = selected === null ? [] : legalTargets(state, selected);

  cells.forEach((cell, square) => {
    const piece = state.board[square];
    const lake = LAKES.includes(square);
    const faceUp = piece && (piece.side === side || piece.revealed || state.phase === "over");
    let label = lake ? text.square.lake : text.square.empty;
    if (piece) {
      label = faceUp
        ? text.square.piece(text.sides[piece.side], text.pieces[piece.kind], RANKS[piece.kind])
        : text.square.hidden(text.sides[piece.side]);
    }
    if (targets.includes(square)) label += `, ${text.square.target}`;
    cell.textContent = faceUp ? (MARKS[piece.kind] ?? String(RANKS[piece.kind])) : "";
    cell.setAttribute("aria-label", `${label}, ${squareName(square)}`);
    cell.setAttribute("aria-selected", String(square === selected));
    cell.className = [
      "army-capture-square",
      lake ? "army-capture-lake" : "",
      piece ? `army-capture-${piece.side}` : "",
      targets.includes(square) ? "army-capture-target" : "",
    ].join(" ");
    cell.tabIndex = square === focused ? 0 : -1;
  });
}

function select(square: number) {
  if (!session) return;
  const state = session.state;
  focused = square;
  if (isRobotTurn(state) || state.phase === "over") return render(state);
  const own = state.board[square]?.side === state.turn;
  const from = selected;
  selected = own && square !== from ? square : null;
  if (from !== null && state.phase === "setup" && own && square !== from) {
    selected = null;
    session.dispatch({ from, to: square, type: "swap" });
  } else if (from !== null && legalTargets(state, from).includes(square)) {
    selected = null;
    session.dispatch({ from, to: square, type: "move" });
  }
  render(session.state);
}

/** Queues the robot's move. Any change to the game replaces the queued move. */
function scheduleRobot(state: GameState) {
  window.clearTimeout(robotTimer);
  if (!isRobotTurn(state) || play.hidden) return;
  robotTimer = window.setTimeout(() => {
    if (session) session.dispatch(robotAction(session.state));
  }, ROBOT_DELAY_MS);
}

function update(state: GameState) {
  selected = null;
  // Any turn change, including undo and redo, hides the board again
  if (viewer !== viewingSide(state)) viewer = null;
  render(state);
  scheduleRobot(state);
}

function startPlaying(state: GameState) {
  viewer = null;
  chooser.hidden = true;
  play.hidden = false;
  if (session) session.reset(state);
  else {
    session = createSession({
      initial: state,
      log: armyCaptureLog,
      name: "army-capture",
      onChange: (next) => {
        saveGame(next, store);
        update(next);
      },
      panel,
      reducer: gameReducer,
    });
    update(state);
  }
}

function start(mode: Mode) {
  const state = newGameState(mode, crypto.getRandomValues(new Int32Array(1))[0]);
  saveGame(state, store);
  startPlaying(state);
}

function showChooser() {
  window.clearTimeout(robotTimer);
  const saved = loadGame(store);
  resumeButton.hidden = saved === null || saved.phase === "over";
  chooser.hidden = false;
  play.hidden = true;
}

requireElement("#army-capture-two").addEventListener("click", () => start("players"));
requireElement("#army-capture-robot").addEventListener("click", () => start("robot"));
resumeButton.addEventListener("click", () => {
  const saved = loadGame(store);
  if (saved) startPlaying(saved);
});
newGameButton.addEventListener("click", showChooser);
readyButton.addEventListener("click", () => session?.dispatch({ type: "ready" }));
showButton.addEventListener("click", () => {
  if (!session) return;
  viewer = viewingSide(session.state);
  render(session.state);
  cells[focused].focus();
});
cells.forEach((cell, square) => cell.addEventListener("click", () => select(square)));
boardElement.addEventListener("keydown", (event) => {
  const step = { ArrowDown: SIZE, ArrowLeft: -1, ArrowRight: 1, ArrowUp: -SIZE }[event.key];
  if (step === undefined || !session) return;
  event.preventDefault();
  const position = order.indexOf(focused);
  const next = position + step;
  const sameRow = Math.floor(next / SIZE) === Math.floor(position / SIZE);
  if (next < 0 || next >= order.length || (Math.abs(step) === 1 && !sameRow)) return;
  focused = order[next];
  render(session.state);
  cells[focused].focus();
});

const saved = loadGame(store);
if (saved && saved.phase !== "over") startPlaying(saved);
else showChooser();
loading.hidden = true;
app.hidden = false;
