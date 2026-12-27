/**
 * @file Once the service worker controls an arcade page, fetches every offline page and its files
 * so the service worker caches them and the whole arcade works offline.
 */
import { OFFLINE_PAGES, OFFLINE_READY, assetUrls, moduleImports } from "../offline";

async function waitForController(): Promise<void> {
  if (navigator.serviceWorker.controller) return;
  await new Promise<void>((resolve) =>
    navigator.serviceWorker.addEventListener("controllerchange", () => resolve(), { once: true }),
  );
}

/** Fetches offline pages and their files through the service worker. Safe to call on every visit. */
export async function warmArcadeCache(): Promise<void> {
  if (!("serviceWorker" in navigator) || !navigator.onLine) return;
  await navigator.serviceWorker.ready;
  await waitForController();
  const started = performance.now();
  const files = new Set<string>();
  for (const page of OFFLINE_PAGES) {
    const response = await fetch(page);
    if (response.ok) for (const url of assetUrls(await response.text())) files.add(url);
  }
  // Follow each script's imports too, since shared chunks aren't listed in the HTML
  const queue = [...files];
  while (queue.length > 0) {
    const url = queue.shift() as string;
    const response = await fetch(url);
    if (!response.ok || !url.endsWith(".js")) continue;
    for (const imported of moduleImports(await response.text(), url)) {
      if (files.has(imported)) continue;
      files.add(imported);
      queue.push(imported);
    }
  }
  console.debug(
    `[arcade] cached ${OFFLINE_PAGES.length} pages and ${files.size} files ${OFFLINE_READY} in ${Math.round(performance.now() - started)} ms`,
  );
}

warmArcadeCache().catch((error: unknown) =>
  console.debug("[arcade] offline caching skipped", error),
);
