/** @file Opens and closes the site menu. */
/** Keeps the menu's expanded, inert, and scroll-lock state in step with its button */
export function handleNavToggle() {
  const toggleButton = document.querySelector("#toggleMenu");
  const siteMenu = document.querySelector("#siteMenu");
  toggleButton?.addEventListener("click", () => {
    if (toggleButton.getAttribute("aria-expanded") === "true") {
      toggleButton.setAttribute("aria-expanded", "false");
      siteMenu?.setAttribute("inert", "");
      document.body.classList.remove("nav-open");
    } else {
      toggleButton.setAttribute("aria-expanded", "true");
      siteMenu?.removeAttribute("inert");
      document.body.classList.add("nav-open");
    }
  });
}
