/** @file Steps number inputs up and down. */
const steppers = document.querySelectorAll<HTMLElement>(".number-stepper");

function requireControl<T extends Element>(stepper: Element, selector: string): T {
  const control = stepper.querySelector<T>(selector);
  if (!control) {
    throw new Error(`Number stepper is missing a required control: ${selector}`);
  }
  return control;
}

for (const stepper of steppers) {
  const input = requireControl<HTMLInputElement>(stepper, "input[type=number]");
  const increaseButton = requireControl<HTMLButtonElement>(
    stepper,
    'button[aria-label^="Increase "]',
  );
  const decreaseButton = requireControl<HTMLButtonElement>(
    stepper,
    'button[aria-label^="Decrease "]',
  );

  function updateButtons() {
    const currentValue = input.valueAsNumber;
    increaseButton.disabled = !Number.isFinite(currentValue) || currentValue >= Number(input.max);
    decreaseButton.disabled = !Number.isFinite(currentValue) || currentValue <= Number(input.min);
  }

  function adjustValue(amount: number) {
    const currentValue = input.valueAsNumber;
    const minimum = Number(input.min);
    const maximum = Number(input.max);
    const startingValue = Number.isFinite(currentValue) ? currentValue : minimum;
    const increment = input.step === "any" ? 1 : Number(input.step);
    input.value = String(
      Math.max(
        minimum,
        Math.min(maximum, startingValue + amount * (Number.isFinite(increment) ? increment : 1)),
      ),
    );
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }

  increaseButton.addEventListener("click", () => adjustValue(1));
  decreaseButton.addEventListener("click", () => adjustValue(-1));
  input.addEventListener("input", updateButtons);
  updateButtons();
}

// Makes this file a module, so its names stay out of the global scope
export {};
