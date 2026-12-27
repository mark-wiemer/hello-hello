/**
 * @file Runs the Five Dice page: mode chooser, dice, score card, robot turns,
 * saved game and activity log. Game rules live in `../five-dice/`.
 */
import { copy } from "../copy";
import { browserStore } from "../store";
import {
  gameReducer,
  isOver,
  isRobotTurn,
  rollsLeft,
  newGameState,
  type GameAction,
  type GameState,
  type Mode,
} from "../five-dice/game";
import { playerName, fiveDiceLog } from "../five-dice/log";
import { robotAction } from "../five-dice/robot";
import { loadGame, saveGame } from "../five-dice/storage";
import {
  LOWER,
  scoreOptions,
  totals,
  UPPER,
  UPPER_BONUS,
  UPPER_BONUS_AT,
  type Category,
} from "../five-dice/scoring";
import { requireElement } from "./dom";
import { createSession, type GameSession } from "./session";

const text = copy.fiveDice;
const store = browserStore();
/** Pip positions for faces 1 to 6, as cells of a 3 by 3 grid numbered row by row */
const PIPS = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
/** Pause between robot steps, so a person can follow along */
const ROBOT_DELAY_MS = 600;
/** How long "roll" stays locked after a roll, so a double tap can't roll twice */
const ROLL_LOCK_MS = 1000;
/** Length of one buzz when the dice roll */
const VIBRATE_MS = 60;
/** The dice merge and spin, then the result stays up */
const SUPER_SPIN_MS = 1500;
const SUPER_SHOW_MS = 1500;

const app = requireElement<HTMLDivElement>("#five-dice-app");
const loading = requireElement<HTMLParagraphElement>("[data-arcade-loading]");
const chooser = requireElement<HTMLElement>("#five-dice-chooser");
const resumeButton = requireElement<HTMLButtonElement>("#five-dice-resume");
const play = requireElement<HTMLElement>("#five-dice-play");
const status = requireElement<HTMLParagraphElement>("#five-dice-status");
const rollButton = requireElement<HTMLButtonElement>("#five-dice-roll");
const upperTable = requireElement<HTMLTableElement>("#five-dice-upper");
const lowerTable = requireElement<HTMLTableElement>("#five-dice-lower");
const newGameButton = requireElement<HTMLButtonElement>("#five-dice-new");
const panel = requireElement<HTMLElement>("[data-activity-panel]");
const diceButtons = [...document.querySelectorAll<HTMLButtonElement>("[data-die]")];

let session: GameSession<GameState, GameAction> | null = null;
let robotTimer: number | undefined;
let rollLocked = false;
/** The score cards to show while the super die spins, so the total doesn't give it away */
let cardsBeforeSuper: GameState["cards"] | null = null;
let superTimer: number | undefined;
let shown: GameState | null = null;
const superBox = requireElement<HTMLDivElement>("#five-dice-super");
const bankRuleBox = requireElement<HTMLInputElement>("#five-dice-bank-rule");
const superRuleBox = requireElement<HTMLInputElement>("#five-dice-super-rule");
const diceRow = requireElement<HTMLElement>("[data-die]").parentElement!;
const nameInputs = [...document.querySelectorAll<HTMLInputElement>("[data-name]")];
const robotResult = requireElement<HTMLParagraphElement>("#five-dice-robot");

/** A die face drawn as SVG, so the pips sit dead center at any size */
function faceImage(value: number): SVGSVGElement {
  const namespace = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(namespace, "svg");
  svg.setAttribute("viewBox", "0 0 30 30");
  svg.setAttribute("aria-hidden", "true");
  for (const cell of PIPS[value - 1]) {
    const pip = document.createElementNS(namespace, "circle");
    pip.setAttribute("cx", String(5 + (cell % 3) * 10));
    pip.setAttribute("cy", String(5 + Math.floor(cell / 3) * 10));
    pip.setAttribute("r", "3");
    pip.setAttribute("fill", "currentColor");
    svg.append(pip);
  }
  return svg;
}

function statusText(state: GameState): string {
  if (!isOver(state)) {
    const name = playerName(state, state.turn);
    return name === text.you ? text.status.yourTurn : text.status.turn(name);
  }
  const scores = state.cards.map((card) => totals(card).total);
  const top = Math.max(...scores);
  if (scores.length === 1) return text.status.soloOver(top);
  const winners = scores.flatMap((score, i) => (score === top ? [playerName(state, i)] : []));
  return text.status.over(winners.join(" & "), top);
}

function renderCard(state: GameState) {
  const human = !isRobotTurn(state) && !isOver(state);
  const options = human && state.rolls > 0 ? scoreOptions(state.dice, state.cards[state.turn]) : {};
  let table = upperTable;
  /** Empties `target`, heads it with the player names, and sends the next rows to it */
  const begin = (target: HTMLTableElement, title: string) => {
    table = target;
    table.replaceChildren();
    const head = table.createTHead().insertRow();
    for (const label of [title, ...state.cards.map((_, i) => playerName(state, i))]) {
      const header = document.createElement("th");
      header.scope = "col";
      // Screen readers hear the heading; hiding it keeps the score columns thin
      const hidden = document.createElement("span");
      hidden.className = "visually-hidden";
      hidden.textContent = label;
      header.append(hidden);
      head.append(header);
    }
  };
  const addRow = (label: string, fill: (cell: HTMLTableCellElement, player: number) => void) => {
    const row = (table.tBodies[0] ?? table.createTBody()).insertRow();
    const header = document.createElement("th");
    header.scope = "row";
    header.textContent = label;
    row.append(header);
    state.cards.forEach((_, player) => {
      const cell = row.insertCell();
      if (player === state.turn && !isOver(state)) cell.className = "five-dice-current";
      fill(cell, player);
    });
  };
  const category = (name: Category) =>
    addRow(text.names[name], (cell, player) => {
      const scored = state.cards[player].scores[name];
      const points = player === state.turn ? options[name] : undefined;
      if (scored !== undefined) cell.textContent = String(scored);
      else if (points !== undefined) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "arcade-button";
        button.textContent = String(points);
        button.setAttribute("aria-label", text.scoreAction(points, text.names[name]));
        button.addEventListener("click", () =>
          session?.dispatch({ category: name, type: "score" }),
        );
        cell.append(button);
      }
    });
  /** A row of numbers; `note` is a second line under the row name */
  const sum = (label: string, value: (player: number) => number, note?: string) => {
    addRow(label, (cell, player) => (cell.textContent = String(value(player))));
    if (!note) return;
    const line = document.createElement("span");
    line.className = "five-dice-note";
    line.textContent = note;
    // The space keeps the two lines apart for screen readers
    table.tBodies[0].lastElementChild?.firstElementChild?.append(" ", line);
  };
  begin(upperTable, text.columns.upper);
  UPPER.forEach(category);
  sum(
    text.totals.upper,
    (i) => totals(state.cards[i]).upper,
    text.totals.upperNote(UPPER_BONUS_AT),
  );
  sum(text.totals.bonus, (i) => totals(state.cards[i]).bonus, text.totals.bonusNote(UPPER_BONUS));
  begin(lowerTable, text.columns.lower);
  LOWER.forEach(category);
  sum(text.totals.fiveOfAKindBonus, (i) => state.cards[i].fiveOfAKindBonus);
  if (state.bankRule) sum(text.bankedRolls, (i) => state.cards[i].bank);
  if (state.superRule) sum(text.totals.superBonus, (i) => state.cards[i].superBonus);
  sum(text.totals.total, (i) => totals(state.cards[i]).total);
}

function render(state: GameState) {
  const robot = isRobotTurn(state);
  const busy = robot || cardsBeforeSuper !== null;
  status.textContent = statusText(state);
  diceButtons.forEach((die, i) => {
    die.replaceChildren(...(state.rolls === 0 ? [] : [faceImage(state.dice[i])]));
    die.setAttribute(
      "aria-label",
      state.rolls === 0 ? text.dieBlank(i + 1) : text.die(i + 1, state.dice[i]),
    );
    die.setAttribute("aria-pressed", String(state.held[i]));
    die.dataset.color = state.rolls > 0 ? String(state.dice[i]) : "";
    die.disabled = busy || state.rolls === 0 || isOver(state);
  });
  rollButton.textContent = text.roll(isOver(state) ? 0 : rollsLeft(state));
  rollButton.disabled =
    rollLocked || busy || isOver(state) || gameReducer(state, { type: "roll" }) === state;
  renderCard(cardsBeforeSuper ? { ...state, cards: cardsBeforeSuper } : state);
  if (cardsBeforeSuper) lockScoring();
}

/** No scoring while the super die spins */
function lockScoring() {
  for (const button of document.querySelectorAll<HTMLButtonElement>(".five-dice-card button")) {
    button.disabled = true;
  }
}

function stopSuper() {
  window.clearTimeout(superTimer);
  cardsBeforeSuper = null;
  superBox.hidden = true;
  diceRow.classList.remove("five-dice-merging");
}

/** Merges the dice into one, spins it, then shows what it landed on. */
function playSuper(state: GameState, before: GameState) {
  cardsBeforeSuper = before.cards;
  superBox.hidden = false;
  superBox.className = "five-dice-super five of a kind-spinning";
  superBox.replaceChildren(faceImage(state.dice[0]));
  diceRow.classList.add("five-dice-merging");
  superTimer = window.setTimeout(() => {
    superBox.className = "five-dice-super";
    superBox.replaceChildren(faceImage(state.superDie!));
    robotResult.textContent = text.log.superDie(state.superDie!, state.superDie === state.dice[0]);
    navigator.vibrate?.(VIBRATE_MS);
    superTimer = window.setTimeout(() => {
      stopSuper();
      render(state);
      scheduleRobot(state);
    }, SUPER_SHOW_MS);
  }, SUPER_SPIN_MS);
}

/** Spins each die that was just rolled. */
function spin(held: boolean[]) {
  diceButtons.forEach((die, i) => {
    die.classList.remove("five-dice-rolling");
    if (held[i]) return;
    void die.offsetWidth; // Restarts the animation on quick rolls
    die.classList.add("five-dice-rolling");
  });
}

/** Buzzes on a roll, starts the super die when one appears, then draws `state`. */
function update(state: GameState) {
  const before = shown;
  shown = state;
  stopSuper();
  if (before && state.rollCount > before.rollCount) {
    navigator.vibrate?.(VIBRATE_MS);
    spin(state.held);
    if (before.superDie === null && state.superDie !== null) playSuper(state, before);
  }
  render(state);
  scheduleRobot(state);
}

/** Queues the robot's next step. Any change to the game replaces the queued step. */
function scheduleRobot(state: GameState) {
  window.clearTimeout(robotTimer);
  if (!isRobotTurn(state) || play.hidden || cardsBeforeSuper) return;
  robotTimer = window.setTimeout(() => {
    if (!session) return;
    const before = session.state;
    const action = robotAction(before);
    // Set the message first: dispatch renders the next turn
    if (action.type === "score") {
      robotResult.textContent = fiveDiceLog.describe(action, before, gameReducer(before, action));
    }
    session.dispatch(action);
  }, ROBOT_DELAY_MS);
}

function startPlaying(state: GameState) {
  robotResult.textContent = "";
  shown = null;
  chooser.hidden = true;
  play.hidden = false;
  // The chooser may have been scrolled; a landscape phone shows the whole game from the top
  if (window.matchMedia("(orientation: landscape) and (max-height: 600px)").matches) {
    window.scrollTo(0, 0);
  }
  if (session) session.reset(state);
  else {
    session = createSession({
      initial: state,
      log: fiveDiceLog,
      name: "five-dice",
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

function start(mode: Mode, players: number) {
  const state = newGameState(mode, players, crypto.getRandomValues(new Int32Array(1))[0], {
    names: nameInputs.slice(0, mode === "robot" ? 1 : players).map((input) => input.value),
    bankRule: bankRuleBox.checked,
    superRule: superRuleBox.checked,
  });
  saveGame(state, store);
  startPlaying(state);
}

function showChooser() {
  window.clearTimeout(robotTimer);
  stopSuper();
  const saved = loadGame(store);
  resumeButton.hidden = saved === null || isOver(saved);
  chooser.hidden = false;
  play.hidden = true;
}

chooser.addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest("button");
  if (button?.dataset.players) start("players", Number(button.dataset.players));
  else if (button?.hasAttribute("data-robot")) start("robot", 2);
});
resumeButton.addEventListener("click", () => {
  const saved = loadGame(store);
  if (saved) startPlaying(saved);
});
newGameButton.addEventListener("click", showChooser);
rollButton.addEventListener("click", () => {
  rollLocked = true;
  session?.dispatch({ type: "roll" });
  window.setTimeout(() => {
    rollLocked = false;
    if (session) render(session.state);
  }, ROLL_LOCK_MS);
});
diceButtons.forEach((die, index) =>
  die.addEventListener("click", () => session?.dispatch({ index, type: "hold" })),
);

const saved = loadGame(store);
if (saved && !isOver(saved)) startPlaying(saved);
else showChooser();
loading.hidden = true;
app.hidden = false;
