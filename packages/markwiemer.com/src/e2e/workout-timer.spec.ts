import { test, expect, type Page } from "@playwright/test";

import { PATHS } from "../scripts/paths";

/** A session link that sets three reps */
const SESSION_LINK = `${PATHS.misc}?reps=3`;

test.describe("workout timer", () => {
  test.describe.configure({ timeout: 10000 });

  test.beforeEach(async ({ page }) => {
    await page.clock.install();
    await page.addInitScript(() => {
      const cues: string[] = [];
      window.localStorage.setItem("__spokenWorkoutCues", JSON.stringify(cues));
      window.localStorage.removeItem("__copiedWorkoutUrl");
      Object.defineProperty(window, "speechSynthesis", {
        configurable: true,
        value: {
          cancel: () => {},
          speak: (utterance: SpeechSynthesisUtterance) => {
            cues.push(utterance.text);
            window.localStorage.setItem("__spokenWorkoutCues", JSON.stringify(cues));
          },
        },
      });
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: {
          writeText: async (text: string) => {
            window.localStorage.setItem("__copiedWorkoutUrl", text);
          },
        },
      });
    });
    await page.goto(PATHS.misc);
  });

  test("runs prep, work, rest, and work with spoken countdowns", async ({ page }) => {
    await page.getByLabel("Reps", { exact: true }).fill("2");
    await page.getByLabel("Time per rep (MM:SS)", { exact: true }).fill("00:03");
    await page.getByLabel("Prep time (MM:SS)", { exact: true }).fill("00:03");
    await page.getByLabel("Rest between reps (MM:SS)", { exact: true }).fill("00:03");
    await page.getByRole("button", { name: "Start workout" }).click();

    const phase = page.locator("#workout-phase");
    const clock = page.locator("#workout-clock");
    await expect(phase).toHaveText("Prepare");
    await expect(clock).toHaveText("00:03");

    await page.clock.runFor(3000);
    await expect(phase).toHaveText("Work 1");
    await expect(page.locator("#workout-announcement")).toHaveText("Work, rep 1 of 2.");

    await page.clock.runFor(3000);
    await expect(phase).toHaveText("Rest 1-2");
    await expect(page.locator("#workout-announcement")).toHaveText("Rest between reps 1 and 2.");

    await page.clock.runFor(3000);
    await expect(phase).toHaveText("Work 2");
    await expect(page.locator("#workout-announcement")).toHaveText("Work, rep 2 of 2.");

    await page.clock.runFor(3000);
    await expect(phase).toHaveText("Completed 2");
    await expect(clock).toHaveText("00:00");
    await expect(page.locator("#workout-announcement")).toHaveText(
      "Workout done. 2 reps completed.",
    );

    const cues = await page.evaluate(
      () => JSON.parse(localStorage.getItem("__spokenWorkoutCues") ?? "[]") as string[],
    );
    expect(cues).toEqual([
      "3",
      "2",
      "1",
      "work 1, 3",
      "2",
      "1",
      "rest, 3",
      "2",
      "1",
      "work 2, 3",
      "2",
      "1",
      "workout done",
    ]);
  });

  test("starts with work when prep and setup are skipped", async ({ page }) => {
    await page.getByLabel("Reps", { exact: true }).fill("1");
    await page.getByLabel("Time per rep (MM:SS)", { exact: true }).fill("00:04");
    await page.getByLabel("Prep time (MM:SS)", { exact: true }).fill("00:00");
    await page.getByLabel("Rest between reps (MM:SS)", { exact: true }).fill("00:00");
    await page.getByRole("button", { name: "Start workout" }).click();

    await expect(page.locator("#workout-phase")).toHaveText("Work 1");
    await expect(page.locator("#workout-clock")).toHaveText("00:04");
    await page.clock.runFor(4000);
    await expect(page.locator("#workout-phase")).toHaveText("Completed 1");

    const cues = await page.evaluate(
      () => JSON.parse(localStorage.getItem("__spokenWorkoutCues") ?? "[]") as string[],
    );
    expect(cues).toEqual(["work 1", "3", "2", "1", "workout done"]);
  });

  test("pause freezes the clock and resume continues it", async ({ page }) => {
    await page.getByLabel("Prep time (MM:SS)", { exact: true }).fill("00:10");
    await page.getByRole("button", { name: "Start workout" }).click();
    const progress = page.getByRole("progressbar");
    await page.clock.runFor(2000);
    await expect(page.locator("#workout-clock")).toHaveText("00:08");
    expect(Number(await progress.getAttribute("aria-valuenow"))).toBeGreaterThan(0);

    await page.getByRole("button", { name: "Pause" }).click();
    const pausedProgress = await progress.getAttribute("aria-valuenow");
    await page.clock.runFor(5000);
    await expect(page.locator("#workout-clock")).toHaveText("00:08");
    await expect(progress).toHaveAttribute("aria-valuenow", pausedProgress ?? "");

    await page.getByRole("button", { name: "Resume" }).click();
    await page.clock.runFor(8000);
    await expect(page.locator("#workout-phase")).toHaveText("Work 1");
  });

  test("reset returns the timer to ready and keeps the selected settings", async ({ page }) => {
    const reps = page.getByLabel("Reps", { exact: true });
    await reps.fill("3");
    await page.getByRole("button", { name: "Start workout" }).click();
    await page.getByRole("button", { name: "Reset" }).click();

    await expect(page.locator("#workout-phase")).toHaveText("Ready");
    await expect(page.locator("#workout-clock")).toHaveText("00:00");
    await expect(reps).toBeEnabled();
    await expect(reps).toHaveValue("3");
  });

  test("counts down from one or two seconds", async ({ page }) => {
    await page.getByLabel("Reps", { exact: true }).fill("2");
    await page.getByLabel("Time per rep (MM:SS)", { exact: true }).fill("00:01");
    await page.getByLabel("Prep time (MM:SS)", { exact: true }).fill("00:02");
    await page.getByLabel("Rest between reps (MM:SS)", { exact: true }).fill("00:02");
    await page.getByRole("button", { name: "Start workout" }).click();

    await expect(page.locator("#workout-phase")).toHaveText("Prepare");
    await expect(page.locator("#workout-countdown")).toHaveText("2");
    await page.clock.runFor(1000);
    await expect(page.locator("#workout-countdown")).toHaveText("1");
    await page.clock.runFor(1000);
    await expect(page.locator("#workout-phase")).toHaveText("Work 1");
    await expect(page.locator("#workout-countdown")).toHaveText("1");
    await page.clock.runFor(1000);
    await expect(page.locator("#workout-phase")).toHaveText("Rest 1-2");
    await expect(page.locator("#workout-countdown")).toHaveText("2");
    await page.clock.runFor(2000);
    await expect(page.locator("#workout-phase")).toHaveText("Work 2");
    await expect(page.locator("#workout-countdown")).toHaveText("1");
    await page.clock.runFor(1000);
    await expect(page.locator("#workout-phase")).toHaveText("Completed 2");

    const cues = await page.evaluate(
      () => JSON.parse(localStorage.getItem("__spokenWorkoutCues") ?? "[]") as string[],
    );
    expect(cues).toEqual(["2", "1", "work 1, 1", "rest, 2", "1", "work 2, 1", "workout done"]);
  });

  test("the rep stepper has large, bounded controls", async ({ page }) => {
    const reps = page.getByLabel("Reps", { exact: true });
    const increase = page.getByRole("button", { name: "Increase reps" });
    const decrease = page.getByRole("button", { name: "Decrease reps" });

    await expect(page.locator(".number-stepper")).toHaveCount(1);
    await expect(page.getByRole("group", { name: "Adjust reps" })).toBeVisible();
    await expect(reps).toHaveValue("18");
    await expect(page.getByLabel("Time per rep (MM:SS)", { exact: true })).toHaveValue("00:20");
    await expect(page.getByLabel("Prep time (MM:SS)", { exact: true })).toHaveValue("00:05");
    await expect(page.getByLabel("Rest between reps (MM:SS)", { exact: true })).toHaveValue(
      "00:05",
    );
    await increase.focus();
    await increase.press("Enter");
    await expect(reps).toHaveValue("19");
    await decrease.click();
    await expect(reps).toHaveValue("18");

    const size = await increase.evaluate((button) => {
      const bounds = button.getBoundingClientRect();
      return { width: bounds.width, height: bounds.height };
    });
    expect(size.width).toBeGreaterThanOrEqual(44);
    expect(size.height).toBeGreaterThanOrEqual(44);

    await page.setViewportSize({ width: 320, height: 800 });
    const controlsFitViewport = await page
      .locator(".number-stepper__buttons")
      .evaluate((element) => {
        const bounds = element.getBoundingClientRect();
        return bounds.left >= 0 && bounds.right <= document.documentElement.clientWidth;
      });
    expect(controlsFitViewport).toBe(true);

    await reps.fill("1");
    await expect(decrease).toBeDisabled();
    await reps.fill("100");
    await expect(increase).toBeDisabled();
  });

  test("the work duration input stays snug against its label", async ({ page }) => {
    const getGeometry = (selector: string) =>
      page.locator(selector).evaluate((input: HTMLInputElement) => {
        const label = input.labels?.[0];
        if (!label) throw new Error("Duration input must have a label.");
        const inputBounds = input.getBoundingClientRect();
        const labelBounds = label.getBoundingClientRect();
        return {
          inputHeight: inputBounds.height,
          labelGap: inputBounds.top - labelBounds.bottom,
        };
      });

    const workGeometry = await getGeometry("#workout-work-duration");
    const prepGeometry = await getGeometry("#workout-prep-duration");
    expect(workGeometry.inputHeight).toBe(prepGeometry.inputHeight);
    expect(workGeometry.labelGap).toBeGreaterThanOrEqual(0);
    expect(workGeometry.labelGap).toBeLessThanOrEqual(4);
  });

  test("a URL restores the customized session settings", async ({ page }) => {
    await page.getByLabel("Reps", { exact: true }).fill("4");
    await page.getByLabel("Time per rep (MM:SS)", { exact: true }).fill("01:15");
    await page.getByLabel("Prep time (MM:SS)", { exact: true }).fill("00:05");
    await page.getByLabel("Rest between reps (MM:SS)", { exact: true }).fill("00:08");
    await page.getByLabel("Speak countdown and work/rest cues").uncheck();

    const savedUrl = new URL(await page.locator("#workout-settings-url").inputValue());
    expect(savedUrl.searchParams.get("reps")).toBe("4");
    expect(savedUrl.searchParams.get("work")).toBe("75");
    expect(savedUrl.searchParams.get("prep")).toBe("5");
    expect(savedUrl.searchParams.get("setup")).toBe("8");
    expect(savedUrl.searchParams.get("speech")).toBe("0");

    await page.getByRole("button", { name: "Copy URL" }).click();
    await expect(page.locator("#workout-share-status")).toHaveText("URL copied.");
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem("__copiedWorkoutUrl")))
      .toBe(savedUrl.href);

    await page.goto(`${savedUrl.pathname}${savedUrl.search}`);
    await expect(page.getByLabel("Reps", { exact: true })).toHaveValue("4");
    await expect(page.getByLabel("Time per rep (MM:SS)", { exact: true })).toHaveValue("01:15");
    await expect(page.getByLabel("Prep time (MM:SS)", { exact: true })).toHaveValue("00:05");
    await expect(page.getByLabel("Rest between reps (MM:SS)", { exact: true })).toHaveValue(
      "00:08",
    );
    await expect(page.getByLabel("Speak countdown and work/rest cues")).not.toBeChecked();
  });

  test.describe("display layout", () => {
    /** The rendered text's box, which can spill past its element's box */
    const textBox = (page: Page, selector: string) =>
      page.locator(selector).evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        const { left, right, top, bottom } = range.getBoundingClientRect();
        return { left, right, top, bottom };
      });
    const box = (page: Page, selector: string) =>
      page.locator(selector).evaluate((element) => {
        const { left, right, top, bottom } = element.getBoundingClientRect();
        return { left, right, top, bottom };
      });

    // The narrowest supported width, the site's breakpoints, and a wide screen
    for (const width of [320, 480, 640, 1280]) {
      for (const title of ["Rest 99-100", "Completed 100"]) {
        test.describe(`"${title}" at ${width}px`, () => {
          test.beforeEach(async ({ page }) => {
            await page.setViewportSize({ width, height: 800 });
            await page.getByLabel("Reps", { exact: true }).fill("100");
            await page.getByLabel("Time per rep (MM:SS)", { exact: true }).fill("00:01");
            await page.getByLabel("Prep time (MM:SS)", { exact: true }).fill("00:00");
            await page.getByLabel("Rest between reps (MM:SS)", { exact: true }).fill("59:59");
            await page.getByRole("button", { name: "Start workout" }).click();
            // 99 reps of work and 98 rests reach the last rest; a week passes the end
            const lastRestMs = (99 + 98 * 3599) * 1000;
            await page.clock.fastForward(
              title === "Completed 100" ? 7 * 24 * 3600 * 1000 : lastRestMs,
            );
            await expect(page.locator("#workout-phase")).toHaveText(title);
          });

          for (const selector of ["#workout-phase", "#workout-clock"]) {
            test(`keeps ${selector} inside the display and left of the pie`, async ({ page }) => {
              const text = await textBox(page, selector);
              const display = await box(page, ".workout-timer__display");
              const pie = await box(page, "#workout-progress");
              expect.soft(text.left).toBeGreaterThanOrEqual(display.left);
              expect.soft(text.right).toBeLessThanOrEqual(pie.left);
            });
          }

          test("keeps the pie inside the display", async ({ page }) => {
            const display = await box(page, ".workout-timer__display");
            const pie = await box(page, "#workout-progress");
            expect(pie.right).toBeLessThanOrEqual(display.right);
          });
        });
      }
    }

    test("hides the countdown visually, leaving it to screen readers", async ({ page }) => {
      const countdown = await box(page, "#workout-countdown");
      expect(countdown.right - countdown.left).toBeLessThanOrEqual(1);
    });

    test("puts the title above the clock", async ({ page }) => {
      const title = await box(page, "#workout-phase");
      const clock = await box(page, "#workout-clock");
      expect(title.bottom).toBeLessThanOrEqual(clock.top);
    });
  });

  test("the session URL sits above the start button", async ({ page }) => {
    const url = await page.locator("#workout-settings-url").boundingBox();
    const start = await page.getByRole("button", { name: "Start workout" }).boundingBox();
    expect(url!.y + url!.height).toBeLessThanOrEqual(start!.y);
  });

  test("Enter in the session URL does not restart the workout", async ({ page }) => {
    await page.getByLabel("Prep time (MM:SS)", { exact: true }).fill("00:10");
    await page.getByRole("button", { name: "Start workout" }).click();
    await page.clock.runFor(2000);
    await page.locator("#workout-settings-url").press("Enter");
    // A restarted workout would still be in prep after these 8.5 s.
    // Read once: a retrying assertion would wait for the restarted timer to catch up
    await page.clock.runFor(8500);
    expect(await page.locator("#workout-phase").textContent()).toBe("Work 1");
  });

  test("Enter in the reps field starts the workout", async ({ page }) => {
    await page.getByLabel("Reps", { exact: true }).press("Enter");
    await expect(page.locator("#workout-phase")).toHaveText("Prepare");
  });

  test("an empty share status adds no space above the start button", async ({ page }) => {
    const row = await page.locator(".workout-timer__share-row").boundingBox();
    const actions = page.locator(".workout-timer__actions");
    const margin = await actions.evaluate((element) =>
      parseFloat(getComputedStyle(element).marginTop),
    );
    const box = await actions.boundingBox();
    expect(box!.y - (row!.y + row!.height)).toBeCloseTo(margin, 0);
  });

  test.describe("remembered settings", () => {
    const reps = (page: Page) => page.getByLabel("Reps", { exact: true });
    // Asked of the page itself: page.url() can lag behind history.replaceState
    const path = (page: Page) => page.evaluate(() => location.pathname + location.search);

    test("a plain visit leaves the address alone", async ({ page }) => {
      expect(await path(page)).toBe(PATHS.misc);
    });

    test("changing a setting leaves the address alone", async ({ page }) => {
      await reps(page).fill("6");
      expect(await path(page)).toBe(PATHS.misc);
    });

    test("reloading restores typed settings", async ({ page }) => {
      await reps(page).fill("6");
      await page.reload();
      await expect(reps(page)).toHaveValue("6");
    });

    test("returning later restores a stepper change", async ({ page }) => {
      await page.getByRole("button", { name: "Increase reps" }).click();
      await page.goto(PATHS.home);
      await page.goto(PATHS.misc);
      await expect(reps(page)).toHaveValue("19");
    });

    test("a session link overrides saved settings", async ({ page }) => {
      await reps(page).fill("6");
      await page.goto(SESSION_LINK);
      await expect(reps(page)).toHaveValue("3");
    });

    test("a session link stays in the address", async ({ page }) => {
      await page.goto(SESSION_LINK);
      expect(await path(page)).toBe(SESSION_LINK);
    });

    test("changing a setting resets a session link's address", async ({ page }) => {
      await page.goto(SESSION_LINK);
      await reps(page).fill("7");
      expect(await path(page)).toBe(PATHS.misc);
    });

    test("resetting the address keeps other parameters", async ({ page }) => {
      await page.goto(`${PATHS.misc}?reps=3&other=1`);
      await page.getByRole("button", { name: "Increase reps" }).click();
      expect(await path(page)).toBe(`${PATHS.misc}?other=1`);
    });

    test("opening a session link again replaces later changes", async ({ page }) => {
      await page.goto(SESSION_LINK);
      await reps(page).fill("7");
      await page.goto(SESSION_LINK);
      await expect(reps(page)).toHaveValue("3");
    });

    test("settings from a session link are remembered", async ({ page }) => {
      await page.goto(SESSION_LINK);
      await page.goto(PATHS.misc);
      await expect(reps(page)).toHaveValue("3");
    });

    test("a change made after opening a session link survives a reload", async ({ page }) => {
      await page.goto(SESSION_LINK);
      await reps(page).fill("7");
      await page.reload();
      await expect(reps(page)).toHaveValue("7");
    });
  });
});
