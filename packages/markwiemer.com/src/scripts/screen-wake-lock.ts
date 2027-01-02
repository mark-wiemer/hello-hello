/** @file Keeps the screen on while something on the page needs it. */

/**
 * Keeps the screen on between `hold` and `release`, in browsers that support wake locks.
 * Browsers drop the lock when the page is hidden, so this asks again when the user comes back.
 */
export function createScreenWakeLock(name: string) {
  let wanted = false;
  let requesting = false;
  let lock: WakeLockSentinel | null = null;
  const log = (...message: unknown[]) => console.debug(`[${name}]`, ...message);

  async function update() {
    if (!wanted) {
      const held = lock;
      lock = null;
      await held?.release();
      return;
    }
    // Older browsers and insecure pages have no `wakeLock`, whatever its type says
    const wakeLock = navigator.wakeLock as WakeLock | undefined;
    if (!wakeLock || lock || requesting || document.visibilityState !== "visible") return;
    requesting = true;
    try {
      const granted = await wakeLock.request("screen");
      lock = granted;
      granted.addEventListener("release", () => {
        if (lock === granted) lock = null;
      });
      log("keeping the screen awake");
    } catch (error) {
      // The browser can refuse, e.g. when the battery is low. The page works fine without it.
      log("couldn't keep the screen awake", error);
    } finally {
      requesting = false;
    }
    // `release` may have come while the browser was deciding
    if (!wanted) await update();
  }

  const set = (next: boolean) => {
    wanted = next;
    update().catch((error: unknown) => log("couldn't let the screen sleep", error));
  };
  document.addEventListener("visibilitychange", () => set(wanted));
  return { hold: () => set(true), release: () => set(false) };
}
