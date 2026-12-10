/**
 * @file Runs the Sudoku page: difficulty chooser, board, digit keypad, notes,
 * options, saved game, and activity log. Game rules live in `../sudoku/`.
 */
import { copy } from "../copy";
import { loadSettings, saveSettings, type Settings } from "../settings";
import { browserStore } from "../store";
import { addedNotes, confettiPieces, justWon, placedCells, waveStep } from "../sudoku/animation";
import { gameReducer, newGameState, type GameState } from "../sudoku/game";
import { SUDOKU_LOG } from "../sudoku/log";
import { loadGame, saveGame } from "../sudoku/storage";
import { CELL_COUNT, findConflicts, generatePuzzle, type Difficulty } from "../sudoku/sudoku";
import { cellView, isDigitUsedUp, keyToAction, SIZE } from "../sudoku/view";
import { createSession, isTextField, type GameSession } from "./session";
import { requireElement } from "./dom";

const text = copy.sudoku;
const store = browserStore();

const app = requireElement<HTMLDivElement>("#sudoku-app");
const loading = requireElement<HTMLParagraphElement>("[data-arcade-loading]");
const chooser = requireElement<HTMLElement>("#sudoku-chooser");
const resumeButton = requireElement<HTMLButtonElement>("#sudoku-resume");
const play = requireElement<HTMLElement>("#sudoku-play");
const board = requireElement<HTMLDivElement>("#sudoku-board");
const wonMessage = requireElement<HTMLDivElement>("#sudoku-won");
const confetti = requireElement<HTMLDivElement>("#sudoku-confetti");
const eraseButton = requireElement<HTMLButtonElement>("#sudoku-erase");
const notesButton = requireElement<HTMLButtonElement>("#sudoku-notes");
const keypad = requireElement<HTMLDivElement>("#sudoku-keypad");
const newGameButton = requireElement<HTMLButtonElement>("#sudoku-new");
const highlightBox = requireElement<HTMLInputElement>("#sudoku-highlight");
const conflictsBox = requireElement<HTMLInputElement>("#sudoku-conflicts");
const panel = requireElement<HTMLElement>("[data-activity-panel]");
const keypadButtons = [...keypad.querySelectorAll<HTMLButtonElement>("[data-digit]")];

/** How many confetti pieces fall when the puzzle is solved. */
const CONFETTI_COUNT = 60;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

let settings: Settings = loadSettings(store);
const cells: HTMLDivElement[] = [];

/** Builds the grid cells and appends them to the DOM. */
function buildBoard() {
  for (let row = 0; row < SIZE; row++) {
    const rowElement = document.createElement("div");
    rowElement.setAttribute("role", "row");
    for (let col = 0; col < SIZE; col++) {
      const index = row * SIZE + col;
      const cell = document.createElement("div");
      cell.className = "sudoku-cell";
      cell.setAttribute("role", "gridcell");
      cell.style.setProperty("--wave-step", String(waveStep(index)));
      cell.addEventListener("click", () => session?.dispatch({ index, type: "select" }));
      cell.addEventListener("focus", () => {
        if (session && session.state.selected !== index)
          session.dispatch({ index, type: "select" });
      });
      cells.push(cell);
      rowElement.append(cell);
    }
    board.append(rowElement);
  }
}

function setFlag(element: HTMLElement, name: string, on: boolean) {
  if (on) element.setAttribute(name, "");
  else element.removeAttribute(name);
}

/** The state last drawn, so `render` can animate only what changed. */
let drawn: GameState | null = null;

/**
 * Shows `value` in `cell`, keeping the existing digit element when nothing changed
 * so a running animation isn't cut short. `plonk` drops the digit onto the board.
 */
function showDigit(cell: HTMLDivElement, value: number, plonk: boolean) {
  const current = cell.querySelector<HTMLSpanElement>(".sudoku-digit");
  if (!plonk && current?.textContent === String(value)) return;
  const digit = document.createElement("span");
  digit.className = "sudoku-digit";
  digit.textContent = String(value);
  setFlag(digit, "data-plonk", plonk);
  cell.replaceChildren(digit);
}

/**
 * Shows `notes` in `cell`, reusing its note elements so running strokes aren't cut short.
 * Each digit in `penciled` gets a fresh element that draws itself in like a pencil stroke.
 */
function showNotes(cell: HTMLDivElement, notes: number[], penciled: Set<number>) {
  let container = cell.querySelector<HTMLSpanElement>(".sudoku-notes");
  if (!container) {
    container = document.createElement("span");
    container.className = "sudoku-notes";
    container.setAttribute("aria-hidden", "true");
    for (let digit = 1; digit <= 9; digit++) container.append(document.createElement("span"));
    cell.replaceChildren(container);
  }
  [...container.children].forEach((old, i) => {
    const digit = i + 1;
    const text = notes.includes(digit) ? String(digit) : "";
    if (penciled.has(digit)) {
      const note = document.createElement("span");
      note.textContent = text;
      note.setAttribute("data-pencil", "");
      old.replaceWith(note);
    } else if (old.textContent !== text) {
      old.textContent = text;
      old.removeAttribute("data-pencil");
    }
  });
}

/** Restarts the attribute-driven animation on `element` by removing and re-adding `name`. */
function replay(element: HTMLElement, name: string) {
  element.removeAttribute(name);
  void element.offsetWidth; // Force a style flush so the animation starts over
  element.setAttribute(name, "");
}

/** Celebrates a solved puzzle: a wave across the board, a bouncy message, and falling confetti. */
function celebrate() {
  console.debug("[arcade:sudoku] celebrate", { reducedMotion: reducedMotion.matches });
  replay(board, "data-celebrate");
  replay(wonMessage, "data-celebrate");
  if (reducedMotion.matches) return;
  confetti.replaceChildren(
    ...confettiPieces(CONFETTI_COUNT, Math.random).map((piece) => {
      const element = document.createElement("span");
      element.dataset.color = piece.color;
      element.style.setProperty("--confetti-delay", `${piece.delay}ms`);
      element.style.setProperty("--confetti-drift", `${piece.drift}vw`);
      element.style.setProperty("--confetti-left", `${piece.left}%`);
      element.style.setProperty("--confetti-spin", `${piece.spin}deg`);
      element.addEventListener("animationend", () => element.remove(), { once: true });
      return element;
    }),
  );
}

/** Draws the board, keypad, and switches from the current state. */
function render(state: GameState) {
  const won = justWon(drawn, state);
  const placed = new Set(placedCells(drawn, state));
  if (placed.size > 0) console.debug("[arcade:sudoku] plonk", [...placed]);
  const penciled = addedNotes(drawn, state);
  if (penciled.length > 0) console.debug("[arcade:sudoku] pencil", penciled);
  drawn = state;
  const conflicts = settings.showConflicts ? findConflicts(state.board) : new Set<number>();
  const focusInBoard = board.contains(document.activeElement);
  for (let index = 0; index < CELL_COUNT; index++) {
    const view = cellView(state, index, settings, conflicts);
    const cell = cells[index];
    cell.dataset.shade = view.shade;
    setFlag(cell, "data-given", view.given);
    setFlag(cell, "data-conflict", view.conflict);
    cell.setAttribute("aria-label", view.label);
    cell.setAttribute("aria-selected", String(index === state.selected));
    // Roving tabindex: only the selected cell, or the first cell, is in the tab order
    cell.tabIndex = index === (state.selected ?? 0) ? 0 : -1;
    if (view.value !== 0) {
      showDigit(cell, view.value, placed.has(index));
    } else {
      const fresh = penciled.filter((note) => note.index === index).map((note) => note.digit);
      showNotes(cell, view.notes, new Set(fresh));
    }
  }
  if (focusInBoard && state.selected !== null) cells[state.selected].focus();

  notesButton.setAttribute("aria-checked", String(state.notesMode));
  keypadButtons.forEach((button, i) => {
    const digit = i + 1;
    button.setAttribute(
      "aria-label",
      state.notesMode ? text.noteDigit(digit) : text.enterDigit(digit),
    );
    const usedUp = isDigitUsedUp(state, digit);
    // Keep keyboard focus on the keypad when the focused digit runs out
    if (usedUp && document.activeElement === button) {
      keypad.querySelector<HTMLButtonElement>("[data-digit]:not(:disabled)")?.focus();
    }
    button.disabled = usedUp;
  });
  wonMessage.textContent = state.won ? text.won : "";
  if (won) celebrate();
  if (!state.won) {
    board.removeAttribute("data-celebrate");
    wonMessage.removeAttribute("data-celebrate");
    confetti.replaceChildren();
  }
}

let session: GameSession<GameState, Parameters<typeof gameReducer>[1]> | null = null;

/** Shows the board for `state`, starting a new activity log. */
function startPlaying(state: GameState) {
  if (session) {
    session.reset(state);
  } else {
    session = createSession({
      initial: state,
      log: SUDOKU_LOG,
      name: "sudoku",
      onChange: (next) => {
        saveGame(next, store);
        render(next);
      },
      panel,
      reducer: gameReducer,
    });
  }
  render(state);
  chooser.hidden = true;
  play.hidden = false;
}

function showChooser(saved: GameState | null) {
  resumeButton.hidden = saved === null || saved.won;
  chooser.hidden = false;
  play.hidden = true;
  chooser.querySelector<HTMLButtonElement>("[data-difficulty]")?.focus();
}

chooser.addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-difficulty]");
  if (!button) return;
  const difficulty = button.dataset.difficulty as Difficulty;
  const started = performance.now();
  const state = newGameState(generatePuzzle(difficulty), difficulty);
  console.debug(
    `[arcade:sudoku] generated ${difficulty} puzzle in ${Math.round(performance.now() - started)} ms`,
  );
  saveGame(state, store);
  startPlaying(state);
});
resumeButton.addEventListener("click", () => {
  const saved = loadGame(store);
  if (saved) startPlaying(saved);
});
newGameButton.addEventListener("click", () => showChooser(session?.state ?? null));
eraseButton.addEventListener("click", () => session?.dispatch({ type: "erase" }));
notesButton.addEventListener("click", () => session?.dispatch({ type: "toggleNotesMode" }));
keypad.addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-digit]");
  if (button) session?.dispatch({ digit: Number(button.dataset.digit), type: "input" });
});

highlightBox.checked = settings.highlightMatches;
conflictsBox.checked = settings.showConflicts;
for (const box of [highlightBox, conflictsBox]) {
  box.addEventListener("change", () => {
    settings = { highlightMatches: highlightBox.checked, showConflicts: conflictsBox.checked };
    saveSettings(settings, store);
    console.debug("[arcade:sudoku] settings", settings);
    if (session) render(session.state);
  });
}

document.addEventListener("keydown", (event) => {
  if (!session || play.hidden || event.ctrlKey || event.metaKey || event.altKey) return;
  if (isTextField(event.target)) return;
  const action = keyToAction(event.key);
  if (!action) return;
  if (action.type === "input" && isDigitUsedUp(session.state, action.digit)) {
    event.preventDefault();
    return;
  }
  // Arrow keys move the selection only from inside the board, so they still scroll the page elsewhere
  if (action.type === "move" && !board.contains(document.activeElement)) return;
  event.preventDefault();
  session.dispatch(action);
});

buildBoard();
const saved = loadGame(store);
console.debug("[arcade:sudoku] loaded", saved ? `${saved.difficulty} game` : "no saved game");
if (saved && !saved.won) startPlaying(saved);
else showChooser(saved);
loading.hidden = true;
app.hidden = false;
