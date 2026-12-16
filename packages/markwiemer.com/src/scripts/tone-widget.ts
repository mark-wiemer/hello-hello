/** @file Plays the tone generator on the misc page. */
type PlaybackState =
  | "stopped"
  | "starting"
  | "playing";

const widget = document.querySelector<HTMLElement>("#tone-widget");
if (!widget) {
  throw new Error("Tone widget markup is missing.");
}
const toneWidget = widget;

function requireElement<T extends Element>(selector: string): T {
  const element = toneWidget.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Tone widget control is missing: ${selector}`);
  }
  return element;
}

const pitchPreset = requireElement<HTMLSelectElement>("#tone-pitch");
const frequencyNumberInput = requireElement<HTMLInputElement>("#tone-frequency-exact");
const frequencyDetails = requireElement<HTMLDetailsElement>("#tone-frequency-details");
const frequencyOutput = requireElement<HTMLOutputElement>("#tone-frequency-value");
const volumeInput = requireElement<HTMLInputElement>("#tone-volume");
const volumeOutput = requireElement<HTMLOutputElement>("#tone-volume-value");
const keepAwakeInput = requireElement<HTMLInputElement>("#tone-keep-awake");
const wakeLockStatus = requireElement<HTMLParagraphElement>("#tone-wake-status");
const playStopButton = requireElement<HTMLButtonElement>("#tone-play-stop");
const errorMessage = requireElement<HTMLParagraphElement>("#tone-error");

const maxOutputGain = 0.1;

let playbackState: PlaybackState = "stopped";
let audioContext: AudioContext | null = null;
let volumeGain: GainNode | null = null;
let oscillator: OscillatorNode | null = null;
let screenWakeLock: WakeLockSentinel | null = null;
let wakeLockRequestPending = false;

function setError(message: string): void {
  errorMessage.textContent = message;
  errorMessage.hidden = false;
}

function clearError(): void {
  errorMessage.textContent = "";
  errorMessage.hidden = true;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function setWakeLockStatus(message: string): void {
  wakeLockStatus.textContent = message;
  wakeLockStatus.hidden = message === "";
}

function shouldKeepScreenAwake(): boolean {
  return playbackState === "playing" && keepAwakeInput.checked;
}

function releaseScreenWakeLock(): void {
  const wakeLockToRelease = screenWakeLock;
  screenWakeLock = null;

  if (wakeLockToRelease) {
    void wakeLockToRelease.release().catch((error: unknown) => {
      setWakeLockStatus(`Unable to release the screen wake lock: ${getErrorMessage(error)}`);
    });
  }
}

function updateScreenWakeLock(): void {
  if (!shouldKeepScreenAwake()) {
    releaseScreenWakeLock();
    setWakeLockStatus("");
    return;
  }

  if (!("wakeLock" in navigator)) {
    setWakeLockStatus("This browser does not support keeping the screen awake.");
    return;
  }

  if (document.visibilityState !== "visible") {
    setWakeLockStatus("The screen wake lock is available while this page is visible.");
    return;
  }

  if (screenWakeLock || wakeLockRequestPending) {
    return;
  }

  wakeLockRequestPending = true;
  void navigator.wakeLock
    .request("screen")
    .then((sentinel) => {
      if (!shouldKeepScreenAwake() || document.visibilityState !== "visible") {
        void sentinel.release().catch((error: unknown) => {
          setWakeLockStatus(`Unable to release the screen wake lock: ${getErrorMessage(error)}`);
        });
        return;
      }

      screenWakeLock = sentinel;
      sentinel.addEventListener(
        "release",
        () => {
          if (screenWakeLock === sentinel) {
            screenWakeLock = null;
          }
          updateScreenWakeLock();
        },
        { once: true },
      );
      setWakeLockStatus("The screen will stay awake while the tone plays.");
    })
    .catch((error: unknown) => {
      if (shouldKeepScreenAwake()) {
        setWakeLockStatus(`Unable to keep the screen awake: ${getErrorMessage(error)}`);
      }
    })
    .finally(() => {
      wakeLockRequestPending = false;
    });
}

function getOutputGain(): number {
  return (Number(volumeInput.value) / 100) * maxOutputGain;
}

function readFrequency(): number | undefined {
  if (frequencyNumberInput.value.trim() === "" || !frequencyNumberInput.validity.valid) {
    frequencyNumberInput.reportValidity();
    setError("Enter a frequency from 20 to 20,000 Hz.");
    return undefined;
  }

  return frequencyNumberInput.valueAsNumber;
}

function updateFrequency(value: number): void {
  const frequency = String(value);
  frequencyNumberInput.value = frequency;
  frequencyOutput.value = `${value.toLocaleString("en-US")} Hz`;
  const matchingPreset = Array.from(pitchPreset.options).find(
    (option) => option.value !== "custom" && Number(option.value) === value,
  );
  pitchPreset.value = matchingPreset?.value ?? "custom";

  if (audioContext && oscillator) {
    try {
      oscillator.frequency.value = value;
    } catch (error) {
      setError(`Unable to update the frequency: ${getErrorMessage(error)}`);
    }
  }
}

function updateControls(): void {
  switch (playbackState) {
    case "stopped":
      playStopButton.textContent = "Play tone";
      break;
    case "starting":
      playStopButton.textContent = "Starting…";
      break;
    case "playing":
      playStopButton.textContent = "Stop tone";
      break;
  }

  playStopButton.disabled = playbackState === "starting";
}

function closeAudioContext(context: AudioContext | null): void {
  if (!context || context.state === "closed") {
    return;
  }

  void context.close().catch((error: unknown) => {
    setError(`Audio context cleanup failed: ${getErrorMessage(error)}`);
  });
}

function finishSession(): void {
  playbackState = "stopped";
  oscillator = null;
  volumeGain = null;
  updateScreenWakeLock();

  const contextToClose = audioContext;
  audioContext = null;

  updateControls();
  clearError();
  closeAudioContext(contextToClose);
}

function handleOscillatorEnded(): void {
  oscillator = null;
  if (playbackState !== "stopped") {
    finishSession();
  }
}

function startOscillator(): void {
  if (!audioContext || !volumeGain) {
    throw new Error("Audio is not ready to play.");
  }

  const nextOscillator = audioContext.createOscillator();
  nextOscillator.type = "sine";
  nextOscillator.frequency.value = Number(frequencyNumberInput.value);
  nextOscillator.connect(volumeGain);
  nextOscillator.onended = handleOscillatorEnded;
  oscillator = nextOscillator;
  nextOscillator.start();
}

async function startTone(): Promise<void> {
  const frequency = readFrequency();
  if (frequency === undefined) {
    return;
  }
  updateFrequency(frequency);

  playbackState = "starting";
  updateControls();
  clearError();

  let context: AudioContext | null = null;

  try {
    if (typeof window.AudioContext !== "function") {
      throw new Error("This browser does not support Web Audio.");
    }

    context = new window.AudioContext();
    audioContext = context;
    volumeGain = context.createGain();
    volumeGain.gain.value = getOutputGain();
    volumeGain.connect(context.destination);

    await context.resume();
    if (context.state !== "running") {
      throw new Error("The browser did not allow audio playback to start.");
    }

    startOscillator();
    playbackState = "playing";
    updateControls();
    updateScreenWakeLock();
  } catch (error) {
    finishSession();
    setError(`Unable to start the tone: ${getErrorMessage(error)}`);
  }
}

function handlePlayStop(): void {
  if (playbackState === "stopped") {
    void startTone();
  } else if (playbackState === "playing") {
    finishSession();
  }
}

pitchPreset.addEventListener("change", () => {
  if (pitchPreset.value === "custom") {
    frequencyDetails.open = true;
    frequencyNumberInput.focus();
    return;
  }

  updateFrequency(Number(pitchPreset.value));
});

frequencyNumberInput.addEventListener("input", () => {
  if (frequencyNumberInput.value !== "" && frequencyNumberInput.validity.valid) {
    updateFrequency(frequencyNumberInput.valueAsNumber);
  }
});

volumeInput.addEventListener("input", () => {
  volumeOutput.value = `${volumeInput.value}%`;

  if (audioContext && volumeGain) {
    try {
      volumeGain.gain.value = getOutputGain();
    } catch (error) {
      setError(`Unable to change the volume: ${getErrorMessage(error)}`);
    }
  }
});

keepAwakeInput.addEventListener("change", () => {
  updateScreenWakeLock();
});

document.addEventListener("visibilitychange", () => {
  updateScreenWakeLock();
});

playStopButton.addEventListener("click", handlePlayStop);
updateControls();

// Makes this file a module, so its names stay out of the global scope
export {};
