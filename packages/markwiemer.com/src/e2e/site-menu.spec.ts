import { test, expect } from "@playwright/test";

import { PATHS } from "../scripts/paths";

test.describe("site navigation", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PATHS.home);
  });

  test("names the navigation landmark and exposes the toggle relationship", async ({ page }) => {
    const toggle = page.getByRole("button", { name: "Toggle site navigation" });
    const navigation = page.getByRole("navigation", { name: "Site navigation" });

    await expect(toggle).toHaveAttribute("aria-controls", "siteMenu");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(navigation).toHaveCount(1);
    await expect(page.locator("#siteMenu")).toHaveAttribute("inert", "");
    await expect(page.locator("#siteMenu")).not.toHaveAttribute("aria-expanded");
  });

  test("opens and closes with the keyboard while keeping expanded state in sync", async ({
    page,
  }) => {
    const toggle = page.getByRole("button", { name: "Toggle site navigation" });
    const menu = page.locator("#siteMenu");

    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(menu).not.toHaveAttribute("inert");

    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "About" })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(toggle).toBeFocused();

    await page.keyboard.press("Space");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toHaveAttribute("inert", "");
  });

  test("provides a visible focus indicator and a 44px navigation toggle target", async ({
    page,
  }) => {
    const toggle = page.getByRole("button", { name: "Toggle site navigation" });

    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(toggle).toBeFocused();
    await expect
      .poll(() => toggle.evaluate((button) => getComputedStyle(button).outlineStyle))
      .toBe("solid");

    const size = await toggle.evaluate((button) => {
      const bounds = button.getBoundingClientRect();
      return { width: bounds.width, height: bounds.height };
    });
    expect(size.width).toBeGreaterThanOrEqual(44);
    expect(size.height).toBeGreaterThanOrEqual(44);
  });

  test("scales the menu glyph to the larger toggle", async ({ page }) => {
    const glyph = page.getByRole("button", { name: "Toggle site navigation" }).locator("svg");
    await expect(glyph.locator("path")).toHaveAttribute("stroke-width", "2");

    const size = await glyph.evaluate((svg) => {
      const bounds = svg.getBoundingClientRect();
      return { width: bounds.width, height: bounds.height };
    });

    expect(size.width).toBeGreaterThanOrEqual(24);
    expect(size.height).toBeGreaterThanOrEqual(24);
  });
});

test.describe("site menu text", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(PATHS.glossary);
  });

  // The closed menu has no width, so any text that can wrap does
  test("never wraps", async ({ page }) => {
    for (const item of await page.locator("#siteMenu li, #siteMenu button, #siteMenu p").all()) {
      const lines = await item.evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size;
      });
      expect.soft(lines, await item.innerText()).toBe(1);
    }
  });

  test("fits in the open menu", async ({ page }) => {
    await page.locator("#toggleMenu").click();
    const menu = page.locator("#siteMenu");
    await expect
      .poll(() => menu.evaluate((element) => element.scrollWidth - element.clientWidth))
      .toBeLessThanOrEqual(0);
  });
});

test.describe("deployment footnote", () => {
  test.use({ locale: "en-US", timezoneId: "America/Los_Angeles" });

  test("ends the menu with the deployment time, in the chosen date format", async ({ page }) => {
    await page.goto(PATHS.home);
    await page.locator("#toggleMenu").click();
    const time = page.locator("#siteMenu > :last-child time");
    const deployedAt = new Date((await time.getAttribute("datetime"))!);

    const system = deployedAt.toLocaleString("en-US", {
      dateStyle: "short",
      timeStyle: "short",
      timeZone: "America/Los_Angeles",
    });
    // Browsers and Node can put different kinds of spaces before "AM" and "PM"
    const plainSpaces = (text: string | null) => text?.replace(/\s/g, " ");
    expect(plainSpaces(await time.textContent())).toBe(plainSpaces(system));

    await page.getByRole("button", { name: "Dates: System" }).click();
    // Sweden writes local dates and times the ISO way
    const iso = deployedAt.toLocaleString("sv-SE", {
      dateStyle: "short",
      timeStyle: "short",
      timeZone: "America/Los_Angeles",
    });
    await expect(time).toHaveText(iso);
  });

  test("links to the GitHub Actions run and commit", async ({ page }) => {
    test.skip(!process.env.GITHUB_ACTIONS, "Only builds in GitHub Actions have a run to link to");
    await page.goto(PATHS.home);
    await page.locator("#toggleMenu").click();
    const links = page.locator("#siteMenu > :last-child a");
    const repo = `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}`;
    await expect(links).toHaveCount(2);
    await expect(links.first()).toHaveAttribute(
      "href",
      `${repo}/actions/runs/${process.env.GITHUB_RUN_ID}`,
    );
    await expect(links.last()).toHaveAttribute("href", `${repo}/commit/${process.env.GITHUB_SHA}`);
  });
});
