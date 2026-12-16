/** @file Lets Space activate the skip link. */
/** Stops Space from scrolling the page while the skip link has focus */
export function activateSkipLinkWithSpace() {
  // we intentionally only apply this to the skip link
  // Space **should** scroll the page for all other links
  const skipLink = document.querySelector<HTMLAnchorElement>(".skip-link");
  if (skipLink) {
    skipLink.addEventListener("keydown", (e) => {
      if (e.key === " " || e.key === "Spacebar") {
        e.preventDefault();
        skipLink.click();
      }
    });
  }
}
