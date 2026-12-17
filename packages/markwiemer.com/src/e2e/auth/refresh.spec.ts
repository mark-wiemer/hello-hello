import { test, expect, type Page } from "@playwright/test";
import { logIn, openMenu } from "./helpers";

/** Marks the stored session's access token as expired, as if the user came back the next day */
async function expireAccessToken(page: Page): Promise<void> {
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find((name) => name.startsWith("oidc.user:"));
    if (!key) throw new Error("No stored OIDC user");
    const user = JSON.parse(localStorage.getItem(key)!);
    user.expires_at = Math.floor(Date.now() / 1000) - 60;
    localStorage.setItem(key, JSON.stringify(user));
  });
}

test("stays logged in after the access token expires, using the refresh token", async ({
  page,
}) => {
  await page.goto("/");
  await logIn(page);
  await expireAccessToken(page);

  await page.reload();
  await openMenu(page);
  const profile = page.getByRole("region", { name: "Profile" });
  await expect(profile.getByText("Hello, Mock User")).toBeVisible();
});
