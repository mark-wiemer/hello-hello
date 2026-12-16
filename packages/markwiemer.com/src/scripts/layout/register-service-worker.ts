/** @file Registers the service worker for PWA support. */
/** Registers `/sw.js` where the browser supports service workers */
export function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }
}
