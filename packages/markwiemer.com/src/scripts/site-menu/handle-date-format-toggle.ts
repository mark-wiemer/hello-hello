/** @file Cycles how dates are written. */
/** Labels the date button, and switches between system and ISO dates on click */
export function handleDateFormatToggle() {
  const datetimeFormatToggle = document.querySelector("#datetimeFormatToggle");
  const formats = ["system", "iso"];
  const labels: Record<string, string> = { system: "System", iso: "ISO" };

  const getStoredFormat = () => localStorage.getItem("dateFormat") || "system";

  const updateButton = (format: string) => {
    if (datetimeFormatToggle) datetimeFormatToggle.textContent = `Dates:\u00a0${labels[format]}`;
  };

  // Initialize button text from current state
  const current = getStoredFormat();
  updateButton(current);

  datetimeFormatToggle?.addEventListener("click", () => {
    const current = getStoredFormat();
    const nextIndex = (formats.indexOf(current) + 1) % formats.length;
    const next = formats[nextIndex];
    if (next === "system") {
      localStorage.removeItem("dateFormat");
    } else {
      localStorage.setItem("dateFormat", next);
    }
    updateButton(next);
    window.dispatchEvent(new Event("dateformat-changed"));
  });
}
