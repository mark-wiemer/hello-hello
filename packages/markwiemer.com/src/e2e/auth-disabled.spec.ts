import { test, expect } from "@playwright/test";

// Production builds set `PUBLIC_AUTH_ENABLED=false`
test("hides the profile section when user accounts are disabled", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Profile" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Log in" })).toHaveCount(0);
});

test("doesn't publish the login callback page when user accounts are disabled", async ({
  page,
}) => {
  const response = await page.goto("/auth/callback");
  expect(response?.status()).toBe(404);
});
