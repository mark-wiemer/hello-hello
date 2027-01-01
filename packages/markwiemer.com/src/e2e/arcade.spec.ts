/** @file End-to-end tests for Katherine's Arcade pages. */
import { expect, test, type Page } from "@playwright/test";

import { copy } from "../scripts/arcade/copy";
import { gameReducer, newGameState, type GameState } from "../scripts/arcade/five-dice/game";
import { GAMES } from "../scripts/arcade/games";
import { ARCADE_PAGES, OFFLINE_READY } from "../scripts/arcade/offline";
import { PATHS } from "../scripts/paths";
import { startGitHubPagesServer } from "./github-pages-server";

/** The cell at `position`, e.g. "box 1, row 1, column 2", once it holds a 5. */
function filledCell(page: Page, position: string) {
  return page.getByRole("gridcell", { name: new RegExp(`^5, .*${position}$`) });
}

/** Starts an easy game, types 5 into the first empty cell in box 1, and returns its position. */
async function placeFiveInEmptyCell(page: Page): Promise<string> {
  await page.goto(PATHS.sudoku);
  await page.getByRole("button", { name: "Easy" }).click();
  const empty = page.getByRole("gridcell", { name: /^Empty, box 1/ }).first();
  const position = ((await empty.getAttribute("aria-label")) ?? "").replace("Empty, ", "");
  await empty.click();
  await page.keyboard.press("5");
  return position;
}

/** Opens a saved game where every cell is filled except the first, which needs a 5. */
async function openAlmostSolvedGame(page: Page) {
  const solution = [
    ..."534678912672195348198342567859761423426853791713924856961537284287419635345286179",
  ].map(Number);
  const puzzle = [0, ...solution.slice(1)];
  await page.addInitScript(
    (saved) => {
      localStorage.setItem("katherines-arcade/sudoku/v1", saved);
    },
    JSON.stringify({
      board: puzzle,
      difficulty: "easy",
      notes: new Array(81).fill(0),
      notesMode: false,
      puzzle,
      selected: 0,
      solution,
      won: false,
    }),
  );
  await page.goto(PATHS.sudoku);
}

test("the arcade page and the games page describe the arcade with the same tagline", async ({
  page,
}) => {
  const tagline = "Quick games without any strings attached!";
  await page.goto(PATHS.arcade);
  await expect(page.locator("h1 ~ p")).toHaveText(tagline);
  await page.goto(PATHS.games);
  const entry = page.getByRole("listitem").filter({ hasText: copy.app.title });
  await expect(entry).toHaveText(`${copy.app.title}: ${tagline}`);
});

test.describe("Katherine's Arcade", () => {
  test("games page links to the arcade", async ({ page }) => {
    await page.goto(PATHS.games);
    await expect(page.getByRole("link", { name: "Katherine's Arcade" })).toHaveAttribute(
      "href",
      PATHS.arcade,
    );
  });

  test("arcade home page links to Sudoku", async ({ page }) => {
    await page.goto(PATHS.arcade);
    await page.getByRole("link", { name: /^Sudoku/ }).click();
    await expect(page).toHaveURL(PATHS.sudoku);
  });

  test("Sudoku places a digit and undoes it", async ({ page }) => {
    const position = await placeFiveInEmptyCell(page);
    await expect.soft(filledCell(page, position)).toBeVisible();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByRole("gridcell", { name: `Empty, ${position}` })).toBeVisible();
  });

  test("Sudoku keeps the game after a reload", async ({ page }) => {
    const position = await placeFiveInEmptyCell(page);
    await expect.soft(filledCell(page, position)).toBeVisible();
    await page.reload();
    await expect(filledCell(page, position)).toBeVisible();
  });

  test("Sudoku notes switch keeps its size when toggled", async ({ page }) => {
    await page.goto(PATHS.sudoku);
    await page.getByRole("button", { name: "Easy" }).click();
    const notes = page.getByRole("switch", { name: "Notes" });
    const digit = page.locator('[data-digit="1"]');
    // Compare sizes and horizontal positions; clicking may scroll the page vertically
    const measure = async () => {
      const [switchBox, digitBox] = [await notes.boundingBox(), await digit.boundingBox()];
      return [switchBox?.width, switchBox?.height, switchBox?.x, digitBox?.x];
    };
    const before = await measure();
    await notes.click();
    await expect.soft(notes.getByText("Notes: On")).toBeVisible();
    expect(await measure()).toEqual(before);
  });

  test("Sudoku notes switch shows only its current label", async ({ page }) => {
    await page.goto(PATHS.sudoku);
    await page.getByRole("button", { name: "Easy" }).click();
    const notes = page.getByRole("switch", { name: "Notes" });
    await notes.click();
    await expect.soft(notes).toHaveAttribute("aria-checked", "true");
    await expect.soft(notes.getByText("Notes: On")).toBeVisible();
    await expect.soft(notes.getByText("Notes: Off")).toBeHidden();
  });

  test("Sudoku page defines its terms in a glossary", async ({ page }) => {
    await page.goto(PATHS.sudoku);
    const glossary = page.getByRole("region", { name: "Glossary" });
    await expect(glossary.getByRole("term").filter({ hasText: "board" })).toBeVisible();
  });

  test("Sudoku disables a digit once all nine are placed", async ({ page }) => {
    await openAlmostSolvedGame(page);
    await expect(page.getByRole("button", { name: "Enter 1" })).toBeDisabled();
  });

  test("Sudoku ignores the keyboard for a digit with all nine placed", async ({ page }) => {
    await openAlmostSolvedGame(page);
    await page.keyboard.press("1");
    await expect(
      page.getByRole("gridcell", { name: /^Empty, box 1, row 1, column 1$/ }),
    ).toBeVisible();
  });

  test("Sudoku keeps offering a digit with fewer than nine placed", async ({ page }) => {
    await openAlmostSolvedGame(page);
    await expect(page.getByRole("button", { name: "Enter 5" })).toBeEnabled();
  });
});

test("Katherine's Arcade plays offline after one visit to the home page", async ({
  context,
  page,
}) => {
  const cached = page.waitForEvent("console", {
    predicate: (message) => message.text().includes(OFFLINE_READY),
    timeout: 5000,
  });
  await page.goto(PATHS.arcade);
  await cached;

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Katherine's Arcade");
  await page.goto(PATHS.sudoku);
  await expect(page.getByRole("button", { name: "Easy" })).toBeVisible();
  await context.setOffline(false);
});

test.describe("Five Dice", () => {
  test("redirects the old address", async ({ page }) => {
    await page.goto("/yahtzee-katherine");
    await expect(page).toHaveURL(PATHS.fiveDice);
    await expect(page.getByRole("heading", { level: 1, name: "Five Dice" })).toBeVisible();
  });

  test("solo: roll, score, then undo", async ({ page }) => {
    await page.goto(PATHS.fiveDice);
    await page.getByRole("button", { name: "Solo" }).click();
    await page.getByRole("button", { name: /^Roll/ }).click();
    await page.getByRole("button", { name: /in Chance$/ }).click();
    await expect(page.getByRole("button", { name: "Roll (3 left)" })).toBeVisible();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByRole("button", { name: /in Chance$/ })).toBeVisible();
  });

  test("passes the turn between players and survives a reload", async ({ page }) => {
    await page.goto(PATHS.fiveDice);
    await page.getByRole("button", { name: "2 players" }).click();
    await page.getByRole("button", { name: /^Roll/ }).click();
    await page.getByRole("button", { name: /in Chance$/ }).click();
    await page.reload();
    await expect(page.getByText("Player 2's turn")).toBeVisible();
  });

  test("the robot takes its turn", async ({ page }) => {
    await page.goto(PATHS.fiveDice);
    await page.getByRole("button", { name: "Play the robot" }).click();
    await page.getByRole("button", { name: /^Roll/ }).click();
    await page.getByRole("button", { name: /in Chance$/ }).click();
    await expect(page.getByText("Your turn")).toBeHidden();
    await expect(page.getByRole("button", { name: "Roll (3 left)" })).toBeEnabled({
      timeout: 8000,
    });
    await expect(page.getByText(/^Robot scored \d+ in /).first()).toBeAttached();
  });

  test("dice don't turn gray when you can't select them", async ({ page }) => {
    await page.goto(PATHS.fiveDice);
    await page.getByRole("button", { name: "Play the robot" }).click();
    const die = page.locator('[data-die="0"]');
    await page.getByRole("button", { name: /^Roll/ }).click();
    await page.getByRole("button", { name: /in Chance$/ }).click();
    // The dice are disabled during the robot's turn
    await expect(die.locator("svg")).toBeAttached({ timeout: 5000 });
    await expect(die).toBeDisabled();
    await expect(die).toHaveCSS("opacity", "1");
  });

  test("shows the upper sum beside the lower section on a phone", async ({ page }) => {
    await page.setViewportSize({ height: 800, width: 360 });
    await page.goto(PATHS.fiveDice);
    await page.getByRole("button", { name: "Play the robot" }).click();
    const upper = page.getByRole("table", { name: "Upper section" });
    const lower = page.getByRole("table", { name: "Lower section" });
    await expect(upper.getByRole("row", { name: /^Upper sum 63\+ for bonus 0/ })).toBeVisible();
    await expect(upper.getByRole("row", { name: /^Upper bonus 35 points 0/ })).toBeVisible();
    const [left, right] = [await upper.boundingBox(), await lower.boundingBox()];
    expect(right?.y).toBe(left?.y);
    expect(right?.x).toBeGreaterThan((left?.x ?? 0) + (left?.width ?? 0));
  });

  test("a double tap rolls once and locks the button for a second", async ({ page }) => {
    await page.goto(PATHS.fiveDice);
    await page.getByRole("button", { name: "Solo" }).click();
    await page.getByRole("button", { name: /^Roll/ }).dblclick();
    const roll = page.getByRole("button", { name: "Roll (2 left)" });
    await expect(roll).toBeDisabled();
    await expect(roll).toBeEnabled({ timeout: 2000 });
  });

  test("keeps score columns thin by hiding the headings", async ({ page }) => {
    await page.setViewportSize({ height: 800, width: 360 });
    await page.goto(PATHS.fiveDice);
    await page.getByRole("button", { name: "4 players" }).click();
    const upper = page.getByRole("table", { name: "Upper section" });
    const heading = upper.getByRole("columnheader", { name: "Player 1" });
    await expect(heading).toBeAttached();
    expect((await heading.locator("span").boundingBox())?.width).toBeLessThanOrEqual(1);
    const score = await upper
      .getByRole("row", { name: /^Upper sum/ })
      .locator("td")
      .first()
      .boundingBox();
    expect(score?.width).toBeLessThan(40);
    const lower = await page.getByRole("table", { name: "Lower section" }).boundingBox();
    expect(lower?.y).toBe((await upper.boundingBox())?.y);
    expect((lower?.x ?? 0) + (lower?.width ?? 0)).toBeLessThanOrEqual(360);
  });

  test("uses a custom name", async ({ page }) => {
    await page.goto(PATHS.fiveDice);
    await page.getByRole("textbox", { name: "Player 1 name" }).fill("Katherine");
    await page.getByRole("button", { name: "2 players" }).click();
    await expect(page.getByText("Katherine's turn")).toBeVisible();
  });

  test("vibrates on a roll and colors dice by number", async ({ page }) => {
    await page.addInitScript(() => {
      const buzzes: unknown[] = [];
      Object.assign(window, { buzzes });
      navigator.vibrate = (pattern) => buzzes.push(pattern) > 0;
    });
    await page.goto(PATHS.fiveDice);
    await page.getByRole("button", { name: "Solo" }).click();
    const colors = () =>
      page
        .locator("[data-die]")
        .evaluateAll((dice) => dice.map((die) => getComputedStyle(die).color));
    const roll = page.getByRole("button", { name: /^Roll/ });
    await roll.click();
    // Two dice share a color exactly when they show the same number
    const faces = await page
      .locator("[data-die] svg")
      .evaluateAll((all) => all.map((svg) => svg.childElementCount));
    const shades = await colors();
    faces.forEach((face, i) => {
      faces.forEach((other, j) => expect(shades[i] === shades[j]).toBe(face === other));
    });
    expect(await page.evaluate("window.buzzes.length")).toBe(1);
  });

  test("Super five of a kind merges the dice and scores a match", async ({ page }) => {
    const isMatch = (seed: number) => {
      const state = gameReducer(almostFiveOfAKind(seed), { type: "roll" });
      return state.superDie === 3 && state.dice.every((die) => die === 3);
    };
    const seed = Array.from({ length: 2000 }, (_, i) => i).find(isMatch)!;
    await page.addInitScript(
      (saved) => localStorage.setItem("katherines-arcade/five-dice/v1", saved),
      JSON.stringify(almostFiveOfAKind(seed)),
    );
    await page.goto(PATHS.fiveDice);
    await page.getByRole("button", { name: /^Roll/ }).click();
    await expect(page.getByText("Super die 3: 150 points!").first()).toBeVisible();
    await expect(page.getByRole("row", { name: /^Super bonus 150/ })).toBeVisible();
  });

  test("explains how to play to new players", async ({ page }) => {
    await page.goto(PATHS.fiveDice);
    await page.locator("summary", { hasText: "How to play" }).click();
    await expect(page.getByText(/13 turns/)).toBeVisible();
  });

  test("spins the dice and banks unused rolls", async ({ page }) => {
    await page.goto(PATHS.fiveDice);
    await page.getByRole("checkbox", { name: /Bank rolls/ }).check();
    await page.getByRole("button", { name: "Solo" }).click();
    await page.getByRole("button", { name: /^Roll/ }).click();
    await expect(page.locator('[data-die="0"]')).toHaveCSS("animation-name", "five-dice-spin");
    await page.getByRole("button", { name: /in Chance$/ }).click();
    await expect(page.getByRole("button", { name: "Roll (5 left)" })).toBeVisible();
  });

  test("centers the pips in each die", async ({ page }) => {
    await page.goto(PATHS.fiveDice);
    await page.getByRole("button", { name: "Solo" }).click();
    await page.getByRole("button", { name: /^Roll/ }).click();
    const die = page.locator('[data-die="0"]');
    await die.evaluate((element) => Promise.all(element.getAnimations().map((a) => a.finished)));
    const [box, face] = [await die.boundingBox(), await die.locator("svg").boundingBox()];
    expect(face!.x + face!.width / 2).toBeCloseTo(box!.x + box!.width / 2, 0);
    expect(face!.y + face!.height / 2).toBeCloseTo(box!.y + box!.height / 2, 0);
  });

  test("puts the dice in a column on the left of a landscape phone", async ({ page }) => {
    await page.setViewportSize({ height: 360, width: 740 });
    await page.goto(PATHS.fiveDice);
    await page.getByRole("button", { name: "Solo" }).click();
    const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
    const [first, last] = [await box('[data-die="0"]'), await box('[data-die="4"]')];
    const roll = await box("#five-dice-roll");
    const card = await box(".five-dice-cards");
    expect(last.x).toBe(first.x);
    expect(last.y).toBeGreaterThan(first.y);
    expect(card.x).toBeGreaterThan(first.x + first.width);
    // All five dice and "roll" fit on screen together
    expect(roll.y + roll.height - first.y).toBeLessThanOrEqual(360);
  });

  test("fits the whole game on a landscape phone without scrolling", async ({ page }) => {
    await page.setViewportSize({ height: 360, width: 740 });
    await page.goto(PATHS.fiveDice);
    // Both optional rules and four players make the biggest score card
    await page.getByRole("checkbox", { name: /Bank rolls/ }).check();
    await page.getByRole("checkbox", { name: /Super five of a kind/ }).check();
    await page.getByRole("button", { name: "4 players" }).click();
    await page.getByRole("button", { name: /^Roll/ }).click();
    for (const part of [
      page.locator("#five-dice-status"),
      page.locator('[data-die="0"]'),
      page.locator("#five-dice-roll"),
      page.locator("#five-dice-upper"),
      page.locator("#five-dice-lower"),
      page.getByRole("button", { name: "Undo" }),
      page.getByRole("button", { name: "New game" }),
    ]) {
      await expect(part).toBeInViewport({ ratio: 1 });
    }
  });

  test("keeps score rows short in portrait", async ({ page }) => {
    await page.setViewportSize({ height: 800, width: 360 });
    await page.goto(PATHS.fiveDice);
    await page.getByRole("button", { name: "4 players" }).click();
    await page.getByRole("button", { name: /^Roll/ }).click();
    const row = page.getByRole("row", { name: /^Chance/ });
    expect((await row.boundingBox())?.height).toBeLessThanOrEqual(28);
    await expect(row.getByRole("button")).toHaveCSS("font-size", "14px");
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width).toBeLessThanOrEqual(360);
  });

  test("keeps dice colored and holdable after the last roll", async ({ page }) => {
    await page.goto(PATHS.fiveDice);
    await page.getByRole("button", { name: "Solo" }).click();
    for (const left of [2, 1, 0]) {
      await page.getByRole("button", { name: /^Roll/ }).click();
      await expect(page.getByRole("button", { name: `Roll (${left} left)` })).toBeVisible();
    }
    const die = page.getByRole("button", { name: /^Die 1/ });
    await expect(die).toHaveAttribute("data-color", /^[1-6]$/);
    await die.click();
    await expect(die).toHaveAttribute("aria-pressed", "true");
  });

  test("outlines a held die without filling it", async ({ page }) => {
    await page.goto(PATHS.fiveDice);
    await page.getByRole("button", { name: "Solo" }).click();
    await page.getByRole("button", { name: /^Roll/ }).click();
    const die = page.getByRole("button", { name: /^Die 1/ });
    const fill = () => die.evaluate((element) => getComputedStyle(element).backgroundColor);
    const unheld = await fill();
    await die.click();
    await expect(die).toHaveAttribute("aria-pressed", "true");
    await expect(die).not.toHaveCSS("box-shadow", "none");
    await page.mouse.move(0, 0);
    expect(await fill()).toBe(unheld);
  });

  test("styles name inputs like the workout timer's time inputs", async ({ page }) => {
    const properties = ["min-height", "padding", "border-radius", "border-top-width", "font-size"];
    const styles = (label: string) =>
      page.getByRole("textbox", { name: label }).evaluate((input, names) => {
        const style = getComputedStyle(input);
        return names.map((name) => style.getPropertyValue(name));
      }, properties);
    await page.goto(PATHS.misc);
    const time = await styles("Time per rep (MM:SS)");
    await page.goto(PATHS.fiveDice);
    expect(await styles("Player 1 name")).toEqual(time);
    expect(time[0]).toBe("40px");
  });

  test("uses the bright theme blue for the text cursor in both themes", async ({ page }) => {
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme });
      await page.goto(PATHS.fiveDice);
      await expect(page.getByRole("textbox").first()).toHaveCSS("caret-color", "rgb(0, 162, 174)");
    }
  });

  test("labels name inputs visibly, without placeholders", async ({ page }) => {
    await page.goto(PATHS.fiveDice);
    await expect(page.locator(".five-dice-names label").first()).toHaveText("Player 1 name");
    await expect(page.locator("[placeholder]")).toHaveCount(0);
  });

  test("gives name inputs a dark background in dark mode", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto(PATHS.fiveDice);
    const input = page.getByRole("textbox").first();
    // The same look as every text input, set in styles.css
    await expect(input).toHaveCSS("background-color", "rgb(0, 0, 0)");
    await expect(input).toHaveCSS("border-top", "1px solid rgb(220, 220, 220)");
    await expect(input).toHaveCSS("border-radius", "4px");
  });

  test("trims the font's extra space so score digits sit in the middle", async ({ page }) => {
    await page.goto(PATHS.fiveDice);
    await page.getByRole("button", { name: "Solo" }).click();
    await page.getByRole("button", { name: /^Roll/ }).click();
    const score = page.getByRole("button", { name: /in Chance$/ });
    await expect(score).toHaveCSS("text-box-trim", "trim-both");
    await expect(score).toHaveCSS("text-box-edge", "cap alphabetic");
  });
});

function almostFiveOfAKind(seed: number): GameState {
  return {
    ...newGameState("players", 1, seed, { superRule: true }),
    dice: [3, 3, 3, 3, 3],
    held: [true, true, true, true, false],
    rolls: 1,
  };
}

/** Without a closing slash, so GitHub Pages redirects it */
const withoutClosingSlash = (path: string) => path.replace(/\/$/, "");

for (const firstPage of ARCADE_PAGES.map(withoutClosingSlash)) {
  test(`Every arcade URL opens offline on GitHub Pages after one visit to ${firstPage}`, async ({
    page,
  }) => {
    const server = await startGitHubPagesServer();
    try {
      const cached = page.waitForEvent("console", {
        predicate: (message) => message.text().includes(OFFLINE_READY),
        timeout: 5000,
      });
      await page.goto(server.url + firstPage);
      await cached;
    } finally {
      // Stopping the server takes the site offline for the service worker too
      await server.close();
    }

    const titles = [copy.app.title, ...GAMES.map((game) => game.title)];
    for (const [index, title] of titles.entries()) {
      const path = withoutClosingSlash(ARCADE_PAGES[index]);
      for (const url of [server.url + path, `${server.url}${path}/`]) {
        await page.goto(url);
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
      }
    }
    // The installed app opens at the manifest's `start_url`
    await page.goto(server.url + PATHS.home);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
}
