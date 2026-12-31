/**
 * @file Runs the Blocked Up page: difficulty chooser, board, dragging, next level,
 * saved game and activity log. Game rules live in `../blocked-up/`.
 */
import { copy } from "../copy";
import { browserStore } from "../store";
import {
  gameReducer,
  isWon,
  newGameState,
  type GameAction,
  type GameState,
} from "../blocked-up/game";
import { searchLevel, type Difficulty, type Puzzle } from "../blocked-up/levels";
import { blockedUpLog, blockName, letterOf, slideTo } from "../blocked-up/log";
import { HEART, slideRange, type Block } from "../blocked-up/rules";
import { loadGame, loadNextLevel, recordWin, saveGame } from "../blocked-up/storage";
import { requireElement } from "./dom";
import { createSession, type GameSession } from "./session";

const text = copy.blockedUp;
const store = browserStore();
/** Longest stretch of level making before the page gets a turn, to keep dragging smooth */
const SLICE_MS = 8;
/** Pointer travel that turns a tap into a drag */
const DRAG_THRESHOLD_PX = 5;
/** Paint colors in blocked-up.css, given to lettered blocks in turn */
const PAINT_COUNT = 4;
const TARGET_CLASS = "blocked-up-target";
const DRAGGING_CLASS = "blocked-up-dragging";

const app = requireElement<HTMLDivElement>("#blocked-up-app");
const loading = requireElement<HTMLParagraphElement>("[data-arcade-loading]");
const chooser = requireElement<HTMLElement>("#blocked-up-chooser");
const resumeButton = requireElement<HTMLButtonElement>("#blocked-up-resume");
const making = requireElement<HTMLParagraphElement>("#blocked-up-making");
const play = requireElement<HTMLElement>("#blocked-up-play");
const levelHeading = requireElement<HTMLHeadingElement>("#blocked-up-level");
const movesLine = requireElement<HTMLSpanElement>("#blocked-up-moves");
const fewestLine = requireElement<HTMLSpanElement>("#blocked-up-fewest");
const board = requireElement<HTMLDivElement>("#blocked-up-board");
const announcer = requireElement<HTMLParagraphElement>("#blocked-up-announcer");
const wonLine = requireElement<HTMLParagraphElement>("#blocked-up-won");
const nextButton = requireElement<HTMLButtonElement>("#blocked-up-next");
const restartButton = requireElement<HTMLButtonElement>("#blocked-up-restart");
const newGameButton = requireElement<HTMLButtonElement>("#blocked-up-new");
const panel = requireElement<HTMLElement>("[data-activity-panel]");
const difficultyButtons = [...document.querySelectorAll<HTMLButtonElement>("[data-difficulty]")];

let session: GameSession<GameState, GameAction> | null = null;
let blockButtons: HTMLButtonElement[] = [];
/** The block whose reachable squares are marked */
let selected: number | null = null;
/** True from the start of a drag until the click it causes, which isn't a tap */
let dragged = false;

/* Making levels */

type LevelRequest = { difficulty: Difficulty; level: number; puzzle: Promise<Puzzle> };
/** The latest level asked for. Starting another one abandons it. */
let latest: LevelRequest | null = null;

/** Makes a level in short slices. It never settles if another request replaces it. */
function requestLevel(difficulty: Difficulty, level: number): Promise<Puzzle> {
  if (latest?.difficulty === difficulty && latest.level === level) return latest.puzzle;
  const started = performance.now();
  const search = searchLevel(difficulty, level);
  const request: LevelRequest = {
    difficulty,
    level,
    puzzle: new Promise((resolve, reject) => {
      function work() {
        if (latest !== request) return;
        try {
          const pause = performance.now() + SLICE_MS;
          while (performance.now() < pause) {
            const step = search.next();
            if (!step.done) continue;
            const elapsed = Math.round(performance.now() - started);
            console.debug(`[arcade:blocked-up] made ${difficulty} level ${level} in ${elapsed} ms`);
            return resolve(step.value);
          }
          window.setTimeout(work);
        } catch (error) {
          reject(error);
        }
      }
      window.setTimeout(work);
    }),
  };
  latest = request;
  return request.puzzle;
}

/* Drawing */

/** Puts an element on the board; blocked-up.css turns these into sizes */
function place(element: HTMLElement, { axis, lane, length, position }: Block) {
  const across = axis === "horizontal";
  element.style.setProperty("--column", String(across ? position : lane));
  element.style.setProperty("--row", String(across ? lane : position));
  element.style.setProperty("--columns", String(across ? length : 1));
  element.style.setProperty("--rows", String(across ? 1 : length));
}

/** Creates one button per block for a new level */
function buildBoard(blocks: Block[]) {
  blockButtons = blocks.map((_, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "blocked-up-block";
    button.dataset.paint = index === HEART ? "heart" : String(index % PAINT_COUNT);
    const face = document.createElement("span");
    face.textContent = index === HEART ? "♥" : letterOf(index);
    button.append(face);
    button.addEventListener("click", () => {
      if (dragged) dragged = false;
      else select(selected === index ? null : index);
    });
    button.addEventListener("keydown", (event) => slideWithKey(event, index));
    button.addEventListener("pointerdown", (event) => startDrag(event, index));
    return button;
  });
  board.replaceChildren(...blockButtons);
}

/** Buttons on the squares the selected block can slide to */
function targetButtons(state: GameState): HTMLButtonElement[] {
  if (selected === null || isWon(state)) return [];
  const index = selected;
  const block = state.blocks[index];
  const { max, min } = slideRange(state.blocks, index);
  return Array.from({ length: max - min + 1 }, (_, i) => min + i)
    .filter((to) => to !== block.position)
    .map((to) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = TARGET_CLASS;
      button.setAttribute("aria-label", text.slide(blockName(index), ...slideTo(block, to)));
      // Mark the square at the block's front edge once it gets there
      const front = to < block.position ? to : to + block.length - 1;
      place(button, { ...block, length: 1, position: front });
      button.addEventListener("click", () => {
        slide(index, to);
        blockButtons[index].focus();
      });
      return button;
    });
}

function blockLabel(index: number, { axis, lane, length, position }: Block): string {
  const name = blockName(index);
  const where = text.place[axis](lane + 1, position + 1, position + length);
  return `${name[0].toUpperCase()}${name.slice(1)}, ${where}`;
}

function render(state: GameState) {
  const won = isWon(state);
  levelHeading.textContent = text.level(text.difficulties[state.difficulty], state.level);
  movesLine.textContent = text.moves(state.moves);
  fewestLine.textContent = text.fewest(state.fewest);
  wonLine.textContent = won ? text.won(state.moves, state.fewest) : "";
  nextButton.hidden = !won;
  restartButton.disabled = state.moves === 0;
  state.blocks.forEach((block, index) => {
    place(blockButtons[index], block);
    blockButtons[index].setAttribute("aria-label", blockLabel(index, block));
    blockButtons[index].setAttribute("aria-pressed", String(index === selected));
  });
  board.querySelectorAll(`.${TARGET_CLASS}`).forEach((target) => target.remove());
  board.append(...targetButtons(state));
}

/* Playing */

function select(index: number | null) {
  selected = index;
  if (session) render(session.state);
}

function slide(block: number, to: number) {
  if (!session) return;
  const before = session.state;
  const action: GameAction = { block, to, type: "slide" };
  session.dispatch(action);
  // A drag that ends where it began still has to snap back into place
  if (session.state === before) return render(before);
  announcer.textContent = blockedUpLog.describe(action, before, session.state);
}

/** The axis and direction each arrow key slides along */
const KEY_STEPS: Partial<Record<string, { axis: Block["axis"]; by: number }>> = {
  ArrowDown: { axis: "vertical", by: 1 },
  ArrowLeft: { axis: "horizontal", by: -1 },
  ArrowRight: { axis: "horizontal", by: 1 },
  ArrowUp: { axis: "vertical", by: -1 },
};

function slideWithKey(event: KeyboardEvent, index: number) {
  dragged = false;
  const step = KEY_STEPS[event.key];
  if (!step || !session) return;
  // Keep the page still even when the block can't go that way
  event.preventDefault();
  const block = session.state.blocks[index];
  if (step.axis === block.axis) slide(index, block.position + step.by);
}

function startDrag(down: PointerEvent, index: number) {
  dragged = false;
  if (!session || down.button !== 0 || !down.isPrimary || isWon(session.state)) return;
  const button = blockButtons[index];
  const state = session.state;
  const block = state.blocks[index];
  const { max, min } = slideRange(state.blocks, index);
  const across = block.axis === "horizontal";
  const squareSize = (across ? button.offsetWidth : button.offsetHeight) / block.length;
  let position = block.position;
  const listening = new AbortController();
  const { signal } = listening;
  button.setPointerCapture(down.pointerId);

  const onMove = (move: PointerEvent) => {
    const travel = across ? move.clientX - down.clientX : move.clientY - down.clientY;
    if (!dragged && Math.abs(travel) < DRAG_THRESHOLD_PX) return;
    dragged = true;
    button.classList.add(DRAGGING_CLASS);
    position = Math.min(max, Math.max(min, block.position + travel / squareSize));
    place(button, { ...block, position });
  };
  const finish = (to: number) => {
    listening.abort();
    button.classList.remove(DRAGGING_CLASS);
    if (!dragged || !session) return;
    // Undo with the keyboard can change the board during a drag
    if (session.state === state) slide(index, to);
    else render(session.state);
  };
  button.addEventListener("pointermove", onMove, { signal });
  button.addEventListener("pointerup", () => finish(Math.round(position)), { signal });
  button.addEventListener("pointercancel", () => finish(block.position), { signal });
}

function update(state: GameState) {
  selected = null;
  if (isWon(state)) recordWin(state.difficulty, state.level, store);
  render(state);
}

function startPlaying(state: GameState) {
  announcer.textContent = "";
  buildBoard(state.blocks);
  chooser.hidden = true;
  making.hidden = true;
  play.hidden = false;
  if (session) session.reset(state);
  else {
    session = createSession({
      initial: state,
      log: blockedUpLog,
      name: "blocked-up",
      onChange: (next) => {
        saveGame(next, store);
        update(next);
      },
      panel,
      reducer: gameReducer,
    });
    update(state);
  }
  // Have the next level ready by the time this one is done
  requestLevel(state.difficulty, state.level + 1).catch((error: unknown) =>
    console.debug("[arcade:blocked-up] couldn't prepare the next level", error),
  );
}

async function start(difficulty: Difficulty, level: number) {
  chooser.hidden = true;
  play.hidden = true;
  making.textContent = text.making;
  making.hidden = false;
  try {
    const state = newGameState(difficulty, level, await requestLevel(difficulty, level));
    saveGame(state, store);
    startPlaying(state);
    levelHeading.focus();
  } catch (error) {
    latest = null;
    showChooser();
    making.textContent =
      copy.app.errorPrefix + (error instanceof Error ? error.message : String(error));
    making.hidden = false;
  }
}

function showChooser() {
  const saved = loadGame(store);
  resumeButton.hidden = saved === null || isWon(saved);
  for (const button of difficultyButtons) {
    const number = button.querySelector("[data-level]");
    const level = loadNextLevel(button.dataset.difficulty as Difficulty, store);
    if (number) number.textContent = text.levelNumber(level);
  }
  chooser.hidden = false;
  making.hidden = true;
  play.hidden = true;
}

for (const button of difficultyButtons) {
  const difficulty = button.dataset.difficulty as Difficulty;
  button.addEventListener("click", () => void start(difficulty, loadNextLevel(difficulty, store)));
}
resumeButton.addEventListener("click", () => {
  const saved = loadGame(store);
  if (saved) startPlaying(saved);
});
nextButton.addEventListener("click", () => {
  if (session) void start(session.state.difficulty, session.state.level + 1);
});
restartButton.addEventListener("click", () => session?.dispatch({ type: "restart" }));
newGameButton.addEventListener("click", showChooser);

const saved = loadGame(store);
if (saved && !isWon(saved)) startPlaying(saved);
else showChooser();
loading.hidden = true;
app.hidden = false;
