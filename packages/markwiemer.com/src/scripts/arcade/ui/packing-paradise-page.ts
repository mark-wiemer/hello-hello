/**
 * @file Runs the Packing Paradise page: the pool, the hand, dragging, the saved game,
 * and the activity log. Game rules live in `../packing-paradise/`.
 */
import { copy } from "../copy";
import { rockArt } from "../packing-paradise/art";
import {
  gameReducer,
  isOver,
  isStuck,
  newGameState,
  poolGoal,
  type GameAction,
  type GameState,
} from "../packing-paradise/game";
import { packingParadiseLog, rockName } from "../packing-paradise/log";
import {
  fits,
  poolMap,
  poolSpaces,
  rockAt,
  rockSpaces,
  sameSpace,
  spotCovering,
  type PackedRock,
  type Rock,
  type Space,
} from "../packing-paradise/rules";
import { loadBest, loadGame, recordScore, saveGame } from "../packing-paradise/storage";
import { browserStore } from "../store";
import { requireElement } from "./dom";
import { createSession } from "./session";

const text = copy.packingParadise;
const store = browserStore();
/** Pointer travel that turns a tap into a drag */
const DRAG_THRESHOLD_PX = 6;
/** How far a dragged rock floats above a finger, so the finger doesn't hide it */
const TOUCH_LIFT_PX = 36;
/** Spaces across a hand button, enough for the longest rock */
const HAND_VIEW = 3.3;
const DRAGGING_CLASS = "packing-paradise-dragging";
const LEAVING_CLASS = "packing-paradise-leaving";
const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

const game = requireElement<HTMLDivElement>("#packing-paradise-game");
const board = requireElement<HTMLDivElement>("#packing-paradise-board");
const turnButton = requireElement<HTMLButtonElement>("#packing-paradise-turn");
const tossButton = requireElement<HTMLButtonElement>("#packing-paradise-toss");
const statusLine = requireElement<HTMLParagraphElement>("#packing-paradise-status");
const levelHeading = requireElement<HTMLHeadingElement>("#packing-paradise-level");
const scoreText = requireElement<HTMLSpanElement>("#packing-paradise-score");
const bestText = requireElement<HTMLSpanElement>("#packing-paradise-best");
const newGameButton = requireElement<HTMLButtonElement>("#packing-paradise-new");
const handButtons = [...document.querySelectorAll<HTMLButtonElement>("[data-hand]")];

const art = document.createElementNS(SVG_NAMESPACE, "svg");
art.setAttribute("aria-hidden", "true");

/** The rock in the hand that turns, gets tossed, or goes where you tap */
let selected = 0;
/** The space that Tab reaches; arrow keys move it */
let current: Space = { column: 0, row: 0 };
let spaceButtons: { button: HTMLButtonElement; space: Space }[] = [];
let drawnPool: number | null = null;
/** Where the selected rock would go */
let preview: PackedRock | null = null;
/** Rocks on their way out, still drawn until the animation ends */
let leaving: PackedRock[] = [];
/** True from the start of a drag until the click it causes, which isn't a tap */
let dragged = false;

/* Drawing */

const at = ({ column, row }: Space, content: string) =>
  `<g transform="translate(${column} ${row})">${content}</g>`;

function drawArt({ pool, rocks }: GameState) {
  const spaces = poolSpaces(pool);
  const squares = spaces
    .map(({ column, row }) => `<rect x="${column}" y="${row}" width="1" height="1"/>`)
    .join("");
  const water = spaces
    .map(({ column, row }) => `<circle cx="${column + 0.5}" cy="${row + 0.5}" r="0.4"/>`)
    .join("");
  const packed = (list: PackedRock[]) => list.map((rock) => at(rock, rockArt(rock))).join("");
  art.innerHTML =
    `<g class="packing-paradise-shore">${squares}</g>` +
    `<g class="packing-paradise-deep">${squares}</g>` +
    `<g class="packing-paradise-water">${water}</g>` +
    packed(rocks) +
    `<g class="${LEAVING_CLASS}">${packed(leaving)}</g>` +
    (preview ? `<g class="packing-paradise-preview">${packed([preview])}</g>` : "");
}

/** Creates one button per space for a new pool */
function buildPool(pool: number) {
  const map = poolMap(pool);
  drawnPool = pool;
  board.style.setProperty("--columns", String(map[0].length));
  board.style.setProperty("--rows", String(map.length));
  art.setAttribute("viewBox", `0 0 ${map[0].length} ${map.length}`);
  const hadFocus = board.contains(document.activeElement);
  const spaces = poolSpaces(pool);
  current = spaces[0];
  spaceButtons = spaces.map((space) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "packing-paradise-space";
    button.style.setProperty("--column", String(space.column + 1));
    button.style.setProperty("--row", String(space.row + 1));
    button.addEventListener("click", () => packCovering(space));
    button.addEventListener("focus", () => {
      current = space;
      updateTabStop();
      if (button.matches(":focus-visible")) showPreview(space);
    });
    button.addEventListener("blur", () => showPreview(null));
    button.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") showPreview(space);
    });
    button.addEventListener("pointerleave", () => showPreview(null));
    button.addEventListener("keydown", (event) => moveWithKey(event, space));
    return { button, space };
  });
  board.replaceChildren(art, ...spaceButtons.map(({ button }) => button));
  updateTabStop();
  if (hadFocus) spaceButtons[0].button.focus({ preventScroll: true });
}

function updateTabStop() {
  for (const { button, space } of spaceButtons)
    button.tabIndex = sameSpace(space, current) ? 0 : -1;
}

function drawHand(state: GameState) {
  state.hand.forEach((rock, index) => {
    const spaces = rockSpaces(rock);
    const middle = (pick: (space: Space) => number) => (Math.max(...spaces.map(pick)) + 1) / 2;
    const left = middle(({ column }) => column) - HAND_VIEW / 2;
    const top = middle(({ row }) => row) - HAND_VIEW / 2;
    const button = handButtons[index];
    button.innerHTML = `<svg aria-hidden="true" viewBox="${left} ${top} ${HAND_VIEW} ${HAND_VIEW}">${rockArt(rock)}</svg>`;
    button.setAttribute("aria-label", text.handRock(rockName(rock), spaces.length));
    button.setAttribute("aria-pressed", String(index === selected));
  });
}

function render(state: GameState) {
  if (state.pool !== drawnPool) buildPool(state.pool);
  for (const { button, space } of spaceButtons) {
    const rock = rockAt(state.rocks, space);
    button.setAttribute(
      "aria-label",
      text.space(space.row + 1, space.column + 1, rock ? rockName(rock) : null),
    );
  }
  drawArt(state);
  drawHand(state);
  const over = isOver(state);
  turnButton.disabled = over;
  tossButton.disabled = over || state.tosses === 0;
  tossButton.textContent = text.toss(state.tosses);
  levelHeading.textContent = text.level(state.pool + 1, state.carried, poolGoal(state.pool));
  scoreText.textContent = text.score(state.score);
  bestText.textContent = text.best(loadBest(store));
}

/* Playing */

const initial = loadGame(store) ?? newGameState(Date.now());
/** The last state drawn, to see which rocks left */
let shown = initial;

const session = createSession<GameState, GameAction>({
  initial,
  log: packingParadiseLog,
  name: "packing-paradise",
  onChange: (next) => {
    saveGame(next, store);
    recordScore(next.score, store);
    leaving =
      next.pool === shown.pool ? shown.rocks.filter((rock) => !next.rocks.includes(rock)) : [];
    shown = next;
    preview = null;
    statusLine.textContent = problem(next);
    render(next);
  },
  panel: requireElement<HTMLElement>("[data-activity-panel]"),
  reducer: gameReducer,
});

/** What stops you from packing, or nothing */
function problem(state: GameState): string {
  if (isOver(state)) return text.over(state.score);
  return isStuck(state) ? text.stuck : "";
}

/** Plays an action and says what happened. Returns false if nothing changed. */
function act(action: GameAction): boolean {
  const before = session.state;
  session.dispatch(action);
  const after = session.state;
  if (after === before) return false;
  const event = packingParadiseLog.describe(action, before, after);
  statusLine.textContent = [event, problem(after)].filter(Boolean).join(". ");
  return true;
}

function showPreview(target: Space | null) {
  const { hand, pool, rocks } = session.state;
  const next =
    target && !isOver(session.state) ? spotCovering(pool, rocks, hand[selected], target) : null;
  if (next === preview) return;
  preview = next;
  drawArt(session.state);
}

function packCovering(target: Space) {
  const { hand, pool, rocks } = session.state;
  if (isOver(session.state)) return;
  const spot = spotCovering(pool, rocks, hand[selected], target);
  if (spot) act({ column: spot.column, hand: selected, row: spot.row, type: "pack" });
  else statusLine.textContent = text.noFit;
}

function turn() {
  act({ hand: selected, type: "turn" });
  if (board.contains(document.activeElement)) showPreview(current);
}

const KEY_STEPS: Partial<Record<string, Space>> = {
  ArrowDown: { column: 0, row: 1 },
  ArrowLeft: { column: -1, row: 0 },
  ArrowRight: { column: 1, row: 0 },
  ArrowUp: { column: 0, row: -1 },
};

/** Moves focus to the next space that way, skipping gaps in the pool */
function moveWithKey(event: KeyboardEvent, from: Space) {
  const step = KEY_STEPS[event.key];
  if (!step) return;
  event.preventDefault();
  const map = poolMap(session.state.pool);
  let { column, row } = from;
  while (map[row]?.[column] !== undefined) {
    column += step.column;
    row += step.row;
    const next = spaceButtons.find(({ space }) => sameSpace(space, { column, row }));
    if (next) return next.button.focus();
  }
}

/* Dragging */

/** A floating copy of a rock, as big as it will be in the pool */
function floatRock(rock: Rock, spaceSize: number) {
  const spaces = rockSpaces(rock);
  const columns = Math.max(...spaces.map(({ column }) => column)) + 1;
  const rows = Math.max(...spaces.map(({ row }) => row)) + 1;
  const element = document.createElementNS(SVG_NAMESPACE, "svg");
  element.setAttribute("aria-hidden", "true");
  element.setAttribute("class", "packing-paradise-dragged");
  element.setAttribute("viewBox", `0 0 ${columns} ${rows}`);
  element.setAttribute("width", String(columns * spaceSize));
  element.setAttribute("height", String(rows * spaceSize));
  element.innerHTML = rockArt(rock);
  game.append(element);
  return { element, height: rows * spaceSize, width: columns * spaceSize };
}

function startDrag(down: PointerEvent, index: number) {
  dragged = false;
  if (down.button !== 0 || !down.isPrimary || isOver(session.state)) return;
  const button = handButtons[index];
  const state = session.state;
  const rock = state.hand[index];
  const spaceSize = board.clientWidth / poolMap(state.pool)[0].length;
  const listening = new AbortController();
  const { signal } = listening;
  let floating: ReturnType<typeof floatRock> | null = null;
  button.setPointerCapture(down.pointerId);

  const onMove = (move: PointerEvent) => {
    const travel = Math.hypot(move.clientX - down.clientX, move.clientY - down.clientY);
    if (!floating) {
      if (travel < DRAG_THRESHOLD_PX) return;
      dragged = true;
      floating = floatRock(rock, spaceSize);
      button.classList.add(DRAGGING_CLASS);
    }
    const lift = move.pointerType === "mouse" ? 0 : floating.height / 2 + TOUCH_LIFT_PX;
    const left = move.clientX - floating.width / 2;
    const top = move.clientY - floating.height / 2 - lift;
    floating.element.style.transform = `translate(${left}px, ${top}px)`;
    const box = board.getBoundingClientRect();
    const spot = {
      ...rock,
      column: Math.round((left - box.left) / spaceSize),
      row: Math.round((top - box.top) / spaceSize),
    };
    preview = fits(state.pool, state.rocks, spot) ? spot : null;
    drawArt(session.state);
  };
  const finish = (drop: boolean) => {
    listening.abort();
    floating?.element.remove();
    button.classList.remove(DRAGGING_CLASS);
    if (!floating) return;
    const spot = preview;
    preview = null;
    // Undo with the keyboard can change the pool during a drag
    if (drop && spot && session.state === state) {
      selected = index;
      act({ column: spot.column, hand: index, row: spot.row, type: "pack" });
    } else render(session.state);
  };
  button.addEventListener("pointermove", onMove, { signal });
  button.addEventListener("pointerup", () => finish(true), { signal });
  button.addEventListener("pointercancel", () => finish(false), { signal });
}

handButtons.forEach((button, index) => {
  button.addEventListener("pointerdown", (event) => startDrag(event, index));
  button.addEventListener("keydown", () => (dragged = false));
  button.addEventListener("click", () => {
    if (dragged) {
      dragged = false;
    } else if (selected === index) {
      turn();
    } else {
      selected = index;
      drawHand(session.state);
    }
  });
});
game.addEventListener("keydown", (event) => {
  if (event.key.toLowerCase() !== "r" || event.ctrlKey || event.metaKey || event.altKey) return;
  turn();
});
art.addEventListener("animationend", () => {
  leaving = [];
  drawArt(session.state);
});
turnButton.addEventListener("click", turn);
tossButton.addEventListener("click", () => act({ hand: selected, type: "toss" }));
newGameButton.addEventListener("click", () => {
  selected = 0;
  session.reset(newGameState(Date.now()));
});

statusLine.textContent = problem(initial);
render(initial);
requireElement<HTMLParagraphElement>("[data-arcade-loading]").hidden = true;
requireElement<HTMLDivElement>("#packing-paradise-app").hidden = false;
