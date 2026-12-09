/**
 * E2E tests for the "feedback" dialog in the site menu:
 * keyboard open and close, validation, successful submit, and the error path.
 * The feedback worker is never contacted: `page.route()` mocks it.
 */
import { test, expect, type Page, type Route } from "@playwright/test";

/** Opens the site menu and returns the "feedback" button inside it. */
async function openMenu(page: Page) {
  await page.getByRole("button", { name: "Toggle site navigation" }).click();
  return page.locator("#siteMenu").getByRole("button", { name: "Feedback" });
}

/** Routes every cross-origin POST (the feedback worker) to `handler`. */
async function mockWorker(page: Page, handler: (route: Route) => Promise<void>) {
  await page.route(
    (url) => url.origin !== "http://localhost:8910",
    async (route) => {
      if (route.request().method() === "OPTIONS") {
        await route.fulfill({
          headers: {
            "access-control-allow-headers": "content-type",
            "access-control-allow-methods": "POST",
            "access-control-allow-origin": "*",
          },
          status: 204,
        });
        return;
      }
      if (route.request().method() !== "POST") {
        await route.continue();
        return;
      }
      await handler(route);
    },
  );
}

test.describe("feedback dialog", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("opens from the site menu and closes with Escape, returning focus", async ({ page }) => {
    const button = await openMenu(page);
    await button.focus();
    await page.keyboard.press("Enter");

    const dialog = page.getByRole("dialog", { name: "Send feedback" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("textbox", { name: "Feedback" })).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(button).toBeFocused();
  });

  test("closes with the close button", async ({ page }) => {
    const button = await openMenu(page);
    await button.click();
    const dialog = page.getByRole("dialog", { name: "Send feedback" });
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toBeHidden();
    await expect(button).toBeFocused();
  });

  test("labels the optional email field and keeps 44px targets", async ({ page }) => {
    await (await openMenu(page)).click();
    const dialog = page.getByRole("dialog", { name: "Send feedback" });
    await expect(dialog.getByRole("textbox", { name: "Contact email (optional)" })).toHaveAttribute(
      "type",
      "email",
    );
    for (const name of ["Send", "Close"]) {
      const box = await dialog.getByRole("button", { name }).boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
      expect(box?.width).toBeGreaterThanOrEqual(44);
    }
  });

  test("requires feedback before sending", async ({ page }) => {
    let requests = 0;
    await mockWorker(page, async (route) => {
      requests++;
      await route.fulfill({ status: 200, json: { ok: true } });
    });
    await (await openMenu(page)).click();
    const dialog = page.getByRole("dialog", { name: "Send feedback" });
    await dialog.getByRole("button", { name: "Send" }).click();

    const feedback = dialog.getByRole("textbox", { name: "Feedback" });
    await expect(feedback).toBeFocused();
    expect(await feedback.evaluate((el: HTMLTextAreaElement) => el.validity.valueMissing)).toBe(
      true,
    );
    expect(requests).toBe(0);
  });

  test("sends feedback and shows a confirmation", async ({ page }) => {
    let body: unknown;
    await mockWorker(page, async (route) => {
      body = route.request().postDataJSON();
      await route.fulfill({
        headers: { "access-control-allow-origin": "*" },
        json: { ok: true },
        status: 200,
      });
    });
    await (await openMenu(page)).click();
    const dialog = page.getByRole("dialog", { name: "Send feedback" });
    await dialog.getByRole("textbox", { name: "Feedback" }).fill("  Love the snake game  ");
    await dialog.getByRole("textbox", { name: "Contact email (optional)" }).fill("me@example.com");
    await dialog.getByRole("button", { name: "Send" }).click();

    await expect(dialog.getByRole("status")).toHaveText("Thanks! Your feedback was sent.");
    expect(body).toEqual({
      email: "me@example.com",
      feedback: "Love the snake game",
      page: "/",
      turnstileToken: "",
      website: "",
    });
    await expect(dialog.getByRole("textbox", { name: "Feedback" })).toHaveValue("");
  });

  test("shows an error and keeps the draft when sending fails", async ({ page }) => {
    await mockWorker(page, async (route) => {
      await route.fulfill({
        headers: { "access-control-allow-origin": "*" },
        json: { error: "Turnstile check failed." },
        status: 400,
      });
    });
    await (await openMenu(page)).click();
    const dialog = page.getByRole("dialog", { name: "Send feedback" });
    await dialog.getByRole("textbox", { name: "Feedback" }).fill("Hello");
    await dialog.getByRole("button", { name: "Send" }).click();

    await expect(dialog.getByRole("alert")).toHaveText(
      "Something went wrong: Turnstile check failed.",
    );
    await expect(dialog.getByRole("textbox", { name: "Feedback" })).toHaveValue("Hello");
    await expect(dialog.getByRole("button", { name: "Send" })).toBeEnabled();
  });
});
