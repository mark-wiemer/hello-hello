/** @file Counts characters in text inputs. */
for (const field of document.querySelectorAll<HTMLElement>("[data-text-input]")) {
  const input = field.querySelector<HTMLInputElement>('input[type="text"]');
  const counter = field.querySelector<HTMLSpanElement>("[data-character-count]");
  if (!input) throw new Error("Text input markup is incomplete.");
  if (!counter) continue;

  const updateCounter = () => {
    const maxLength = input.maxLength;
    const countFormat =
      counter.dataset.characterCountFormat || "{count} / {max}";
    counter.textContent = countFormat
      .replace("{count}", String(input.value.length))
      .replace("{max}", String(maxLength));
    counter.hidden = input.value.length < Math.ceil(maxLength / 2);
  };

  input.addEventListener("input", updateCounter);
  input.addEventListener("change", updateCounter);
  input.addEventListener("focus", updateCounter);
  updateCounter();
}

// Makes this file a module, so its names stay out of the global scope
export {};
