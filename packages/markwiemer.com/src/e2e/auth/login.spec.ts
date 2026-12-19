import { test, expect } from "@playwright/test";
import { clickProfileButton, logIn, openMenu } from "./helpers";

test("logs in with the IdP, greets the user, and logs out", async ({ page }) => {
  await page.goto("/");
  await logIn(page);
  await openMenu(page);
  const profile = page.getByRole("region", { name: "Profile" });
  await expect(profile.getByText("Hello, Mock User")).toBeVisible();
  await expect(profile.getByText("More profile features coming soon.")).toBeVisible();
  // Close the menu so the helper can reopen it
  await openMenu(page);

  await clickProfileButton(page, "Log out", "/");
  await openMenu(page);
  await expect(profile.getByRole("button", { name: "Log in" })).toBeVisible();
  await expect(profile.getByText("Hello,")).toHaveCount(0);
});

test("returns to the page where the user started logging in", async ({ page }) => {
  await page.goto("/glossary");
  await logIn(page);
  expect(new URL(page.url()).pathname).toBe("/glossary");
});

test("asks for terms and privacy consent separately before logging in", async ({ page }) => {
  await page.goto("/");
  await openMenu(page);
  const profile = page.getByRole("region", { name: "Profile" });
  await expect(profile.getByText("Accounts are experimental")).toBeVisible();
  const logInButton = profile.getByRole("button", { name: "Log in" });
  const terms = profile.getByRole("checkbox", { name: /I accept the terms/ });
  const privacy = profile.getByRole("checkbox", { name: /I consent/ });
  await expect(profile.getByRole("link", { name: "privacy notice" })).toHaveAttribute(
    "href",
    "/terms#privacy",
  );

  await expect(logInButton).toBeDisabled();
  await terms.check();
  await expect(logInButton).toBeDisabled();
  await privacy.check();
  await expect(logInButton).toBeEnabled();
  await terms.uncheck();
  await expect(logInButton).toBeDisabled();
});
