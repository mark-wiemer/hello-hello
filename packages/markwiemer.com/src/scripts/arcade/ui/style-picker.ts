/**
 * @file Wires every arcade style picker on the page: shows the saved style,
 * then saves and applies a new one as soon as the player picks it.
 */
import { browserStore } from "../store";
import { loadStyle, parseStyle, saveStyle } from "../style";

const store = browserStore();

/** Sets the style on the page root, where `arcade.css` looks for it. */
function applyStyle(style: string) {
  document.documentElement.dataset.arcadeStyle = style;
}

for (const picker of document.querySelectorAll<HTMLElement>("[data-style-picker]")) {
  const select = picker.querySelector("select");
  if (!select) throw new Error("Arcade style picker is missing its <select>");
  select.value = loadStyle(store);
  select.addEventListener("change", () => {
    const style = parseStyle(select.value);
    saveStyle(style, store);
    applyStyle(style);
    console.debug("[arcade] style", style);
  });
  picker.hidden = false;
}
