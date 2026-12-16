/** @file Cycles the site's theme. */
/** Labels the theme button, and cycles system, light, and dark on click */
export function handleThemeToggle() {
  const themeToggle = document.querySelector("#themeToggle");
  const themes = ["system", "light", "dark"];
  const labels: Record<string, string> = { system: "System", light: "Light", dark: "Dark" };

  const getStoredTheme = () => localStorage.getItem("theme") || "system";

  const applyTheme = (theme: string) => {
    if (theme === "system") {
      document.documentElement.removeAttribute("data-theme");
    } else {
      document.documentElement.setAttribute("data-theme", theme);
    }
  };

  const updateButton = (theme: string) => {
    if (themeToggle) themeToggle.textContent = `Theme:\u00a0${labels[theme]}`;
  };

  // Initialize button text from current state
  const current = getStoredTheme();
  updateButton(current);

  themeToggle?.addEventListener("click", () => {
    const current = getStoredTheme();
    const nextIndex = (themes.indexOf(current) + 1) % themes.length;
    const next = themes[nextIndex];
    if (next === "system") {
      localStorage.removeItem("theme");
    } else {
      localStorage.setItem("theme", next);
    }
    applyTheme(next);
    updateButton(next);
  });
}
