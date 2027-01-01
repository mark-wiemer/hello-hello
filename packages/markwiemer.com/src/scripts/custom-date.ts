/** @file Writes dates in the user's chosen format. */
/** A UTC date and time in the user's time zone */
function formatDateTime(date: Date, format: string) {
  if (format !== "iso") {
    return date.toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" });
  }
  const pad = (part: number) => String(part).padStart(2, "0");
  const day = [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join("-");
  return `${day} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatCustomDates() {
  const format = localStorage.getItem("dateFormat") || "system";
  document.querySelectorAll("time.custom-date").forEach((el) => {
    const isoDate = el.getAttribute("datetime");
    if (!isoDate) return;
    if (isoDate.includes("T")) {
      el.textContent = formatDateTime(new Date(isoDate), format);
      return;
    }
    // Parse as local date to avoid timezone offset issues
    const date = new Date(isoDate + "T00:00:00");
    el.textContent = format === "iso" ? isoDate : date.toLocaleDateString();
  });
}
formatCustomDates();
window.addEventListener("dateformat-changed", formatCustomDates);

// Makes this file a module, so its names stay out of the global scope
export {};
