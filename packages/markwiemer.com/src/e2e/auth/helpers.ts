import type { Page } from "@playwright/test";

export async function openMenu(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Toggle site navigation" }).click();
}

/** Resolves on the next navigation to `path`, ignoring the current URL */
export function nextNavigationTo(page: Page, path: string): Promise<unknown> {
  return page
    .waitForEvent("framenavigated", {
      predicate: (frame) => frame === page.mainFrame() && new URL(frame.url()).pathname === path,
    })
    .then(() => page.waitForLoadState());
}

/** Clicks a button in the "Profile" section of the site menu and waits to land on `path` */
export async function clickProfileButton(page: Page, name: string, path: string): Promise<void> {
  await openMenu(page);
  const landed = nextNavigationTo(page, path);
  await page.getByRole("region", { name: "Profile" }).getByRole("button", { name }).click();
  await landed;
}

/** Ticks the terms and privacy boxes in the open site menu */
export async function acceptTermsAndPrivacy(page: Page): Promise<void> {
  const profile = page.getByRole("region", { name: "Profile" });
  await profile.getByRole("checkbox", { name: /I accept the terms/ }).check();
  await profile.getByRole("checkbox", { name: /I consent/ }).check();
}

/** Logs in with the mock IdP from the current page, which it returns to */
export async function logIn(page: Page): Promise<void> {
  await openMenu(page);
  await acceptTermsAndPrivacy(page);
  const landed = nextNavigationTo(page, new URL(page.url()).pathname);
  await page
    .getByRole("region", { name: "Profile" })
    .getByRole("button", { name: "Log in" })
    .click();
  await landed;
}
