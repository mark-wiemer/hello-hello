/** @file Applies the saved theme before the first paint. */
/** Sets the theme the user chose, leaving the system theme otherwise */
export function applySavedTheme() {
  const theme = localStorage.getItem("theme");
  if (theme === "light" || theme === "dark") {
    document.documentElement.setAttribute("data-theme", theme);
  }
}
