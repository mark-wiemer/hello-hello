/**
 * @file Runs the Five Dice page: dice, roll button, score card, saved game and activity log.
 * Game rules live in `../five-dice/`.
 */
import { copy } from "../copy";
import { describeAction } from "../five-dice/describe";
import {
  gameReducer,
  isGameOver,
  newGameState,
  randomSeed,
  type GameAction,
  type GameState,
} from "../five-dice/game";
import { totals, UPPER_BONUS_THRESHOLD, type Category } from "../five-dice/scoring";
import { loadGame, saveGame } from "../five-dice/storage";
import { dieView, scoreRowView, statusText } from "../five-dice/view";
import { browserStore } from "../store";
import { requireElement } from "./dom";
import { createSession } from "./session";

const text = copy.fiveDice;
const store = browserStore();

const app = requireElement<HTMLDivElement>("#dice-app");
const loading = requireElement<HTMLParagraphElement>("[data-arcade-loading]");
const status = requireElement<HTMLParagraphElement>("#dice-status");
const diceRow = requireElement<HTMLDivElement>("#dice-row");
const rollButton = requireElement<HTMLButtonElement>("#dice-roll");
const newGameButton = requireElement<HTMLButtonElement>("#dice-new");
const upperTotal = requireElement<HTMLParagraphElement>("#dice-upper-total");
const grandTotal = requireElement<HTMLParagraphElement>("#dice-grand-total");
const panel = requireElement<HTMLElement>("[data-activity-panel]");
const dieButtons = [...diceRow.querySelectorAll<HTMLButtonElement>("[data-die]")];
const scoreButtons = [...document.querySelectorAll<HTMLButtonElement>("[data-category]")];

/** Draws dice, roll button, score card and totals from the current state. */
function render(state: GameState) {
  status.textContent = statusText(state);
  dieButtons.forEach((button, index) => {
    const view = dieView(state, index);
    button.disabled = !view.enabled;
    button.setAttribute("aria-label", view.label);
    button.setAttribute("aria-pressed", String(view.held));
    button.querySelectorAll<HTMLSpanElement>(".dice-pip").forEach((pip, cell) => {
      if (view.pips.includes(cell)) pip.setAttribute("data-on", "");
      else pip.removeAttribute("data-on");
    });
  });
  const over = isGameOver(state);
  rollButton.textContent = text.rollText(state.rollsLeft);
  rollButton.disabled = state.rollsLeft === 0 || over;
  rollButton.hidden = over;
  newGameButton.hidden = !over;
  for (const button of scoreButtons) {
    const view = scoreRowView(state, button.dataset.category as Category);
    button.disabled = !view.enabled;
    button.setAttribute("aria-label", view.label);
    if (view.scored) button.setAttribute("data-scored", "");
    else button.removeAttribute("data-scored");
    const points = button.querySelector(".dice-score__points");
    if (points) points.textContent = view.points;
  }
  const sums = totals(state.card);
  upperTotal.textContent = text.upperTotal(sums.upper, UPPER_BONUS_THRESHOLD, sums.bonus);
  grandTotal.textContent = text.grandTotal(sums.grand);
}

const saved = loadGame(store);
console.debug(
  "[arcade:five-dice] loaded",
  saved ? `turn ${Object.keys(saved.card).length + 1}` : "no saved game",
);
const initial = saved ?? newGameState(randomSeed());
const session = createSession<GameState, GameAction>({
  initial,
  log: { describe: describeAction },
  name: "five-dice",
  onChange: (state) => {
    saveGame(state, store);
    render(state);
  },
  panel,
  reducer: gameReducer,
});

rollButton.addEventListener("click", () => session.dispatch({ type: "roll" }));
newGameButton.addEventListener("click", () => {
  session.reset(newGameState(randomSeed()));
  rollButton.focus();
});
diceRow.addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-die]");
  if (button) session.dispatch({ index: Number(button.dataset.die), type: "toggleHold" });
});
for (const button of scoreButtons) {
  button.addEventListener("click", () => {
    session.dispatch({ category: button.dataset.category as Category, type: "score" });
    // The scored row is now disabled, so keep focus somewhere useful
    (isGameOver(session.state) ? newGameButton : rollButton).focus();
  });
}

render(initial);
saveGame(initial, store);
loading.hidden = true;
app.hidden = false;
