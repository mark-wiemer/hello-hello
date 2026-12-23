/**
 * @file Runs the Yahtzee page: mode chooser, dice, score card, robot turns,
 * saved game and activity log. Game rules live in `../yahtzee/`.
 */
import { copy } from "../copy";
import { browserStore } from "../store";
import {
  gameReducer,
  isOver,
  isRobotTurn,
  newGameState,
  type GameAction,
  type GameState,
  type Mode,
} from "../yahtzee/game";
import { playerName, yahtzeeLog } from "../yahtzee/log";
import { robotAction } from "../yahtzee/robot";
import { loadGame, saveGame } from "../yahtzee/storage";
import { LOWER, scoreOptions, totals, UPPER, type Category } from "../yahtzee/yahtzee";
import { requireElement } from "./dom";
import { createSession, type GameSession } from "./session";

const text = copy.yahtzee;
const store = browserStore();
const FACES = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
/** Pause between robot steps, so a person can follow along */
const ROBOT_DELAY_MS = 600;

const app = requireElement<HTMLDivElement>("#yahtzee-app");
const loading = requireElement<HTMLParagraphElement>("[data-arcade-loading]");
const chooser = requireElement<HTMLElement>("#yahtzee-chooser");
const resumeButton = requireElement<HTMLButtonElement>("#yahtzee-resume");
const play = requireElement<HTMLElement>("#yahtzee-play");
const status = requireElement<HTMLParagraphElement>("#yahtzee-status");
const rollButton = requireElement<HTMLButtonElement>("#yahtzee-roll");
const table = requireElement<HTMLTableElement>("#yahtzee-card");
const newGameButton = requireElement<HTMLButtonElement>("#yahtzee-new");
const panel = requireElement<HTMLElement>("[data-activity-panel]");
const diceButtons = [...document.querySelectorAll<HTMLButtonElement>("[data-die]")];

let session: GameSession<GameState, GameAction> | null = null;
let robotTimer: number | undefined;
const robotResult = requireElement<HTMLParagraphElement>("#yahtzee-robot");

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
  table.replaceChildren();
  const addRow = (label: string, fill: (cell: HTMLTableCellElement, player: number) => void) => {
    const row = table.insertRow();
    const header = document.createElement("th");
    header.scope = "row";
    header.textContent = label;
    row.append(header);
    state.cards.forEach((_, player) => {
      const cell = row.insertCell();
      if (player === state.turn && !isOver(state)) cell.className = "yahtzee-current";
      fill(cell, player);
    });
  };
  const head = table.createTHead().insertRow();
  for (const label of [text.scoreCard, ...state.cards.map((_, i) => playerName(state, i))]) {
    const header = document.createElement("th");
    header.scope = "col";
    header.textContent = label;
    head.append(header);
  }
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
  const sum = (label: string, value: (player: number) => number) =>
    addRow(label, (cell, player) => (cell.textContent = String(value(player))));
  UPPER.forEach(category);
  sum(text.totals.bonus, (i) => totals(state.cards[i]).bonus);
  LOWER.forEach(category);
  sum(text.totals.yahtzeeBonus, (i) => state.cards[i].yahtzeeBonus);
  sum(text.totals.total, (i) => totals(state.cards[i]).total);
}

function render(state: GameState) {
  const robot = isRobotTurn(state);
  status.textContent = statusText(state);
  diceButtons.forEach((die, i) => {
    die.textContent = state.rolls === 0 ? "" : FACES[state.dice[i] - 1];
    die.setAttribute(
      "aria-label",
      state.rolls === 0 ? text.dieBlank(i + 1) : text.die(i + 1, state.dice[i]),
    );
    die.setAttribute("aria-pressed", String(state.held[i]));
    die.disabled = robot || state.rolls === 0 || state.rolls >= 3 || isOver(state);
  });
  rollButton.textContent = text.roll(3 - state.rolls);
  rollButton.disabled = robot || isOver(state) || gameReducer(state, { type: "roll" }) === state;
  renderCard(state);
}

/** Queues the robot's next step. Any change to the game replaces the queued step. */
function scheduleRobot(state: GameState) {
  window.clearTimeout(robotTimer);
  if (!isRobotTurn(state) || play.hidden) return;
  robotTimer = window.setTimeout(() => {
    if (!session) return;
    const before = session.state;
    const action = robotAction(before);
    // Set the message first: dispatch renders the next turn
    if (action.type === "score") {
      robotResult.textContent = yahtzeeLog.describe(action, before, gameReducer(before, action));
    }
    session.dispatch(action);
  }, ROBOT_DELAY_MS);
}

function startPlaying(state: GameState) {
  robotResult.textContent = "";
  chooser.hidden = true;
  play.hidden = false;
  if (session) session.reset(state);
  else {
    session = createSession({
      initial: state,
      log: yahtzeeLog,
      name: "yahtzee",
      onChange: (next) => {
        saveGame(next, store);
        render(next);
        scheduleRobot(next);
      },
      panel,
      reducer: gameReducer,
    });
    render(state);
    scheduleRobot(state);
  }
}

function start(mode: Mode, players: number) {
  const state = newGameState(mode, players, crypto.getRandomValues(new Int32Array(1))[0]);
  saveGame(state, store);
  startPlaying(state);
}

function showChooser() {
  window.clearTimeout(robotTimer);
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
rollButton.addEventListener("click", () => session?.dispatch({ type: "roll" }));
diceButtons.forEach((die, index) =>
  die.addEventListener("click", () => session?.dispatch({ index, type: "hold" })),
);

const saved = loadGame(store);
if (saved && !isOver(saved)) startPlaying(saved);
else showChooser();
loading.hidden = true;
app.hidden = false;
