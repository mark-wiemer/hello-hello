/** @file Makes both halves of the resume's colophon the same width. */
/** Sizes the elements `<id>-left` and `<id>-right` to the wider of the two */
export function equalizeColophonWidths(id: string) {
  function equalize() {
    const left = document.getElementById(`${id}-left`);
    const right = document.getElementById(`${id}-right`);
    if (!left || !right) return;

    // Reset widths to auto to measure natural sizes
    left.style.width = "auto";
    right.style.width = "auto";

    // add a 2px buffer to prevent wrapping
    const maxWidth = Math.max(left.offsetWidth, right.offsetWidth) + 2;
    left.style.width = `${maxWidth}px`;
    right.style.width = `${maxWidth}px`;
  }

  document.addEventListener("DOMContentLoaded", equalize);
  window.addEventListener("resize", equalize);
}
