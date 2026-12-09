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

/** Logs in with the mock IdP from the current page, which it returns to */
export async function logIn(page: Page): Promise<void> {
  await clickProfileButton(page, "Log in", new URL(page.url()).pathname);
}
