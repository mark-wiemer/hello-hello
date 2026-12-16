/** @file Runs the workout timer on the misc page. */
import {
  loadSavedQuery,
  parseSettings,
  saveQuery,
  type TimerSettings,
  withoutSettings,
  withSettings,
} from "@/scripts/workout-timer/settings";

type PhaseType = "prep" | "work" | "rest";

interface Phase {
  type: PhaseType;
  durationSeconds: number;
  rep: number;
}

type TimerState = "ready" | "running" | "paused" | "complete";

function requireElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Workout timer control is missing: ${selector}`);
  }
  return element;
}

const form = requireElement<HTMLFormElement>("#workout-timer-form");
const settings = requireElement<HTMLFieldSetElement>("#workout-timer-settings");
const repsInput = requireElement<HTMLInputElement>("#workout-reps");
const workDurationInput = requireElement<HTMLInputElement>("#workout-work-duration");
const prepDurationInput = requireElement<HTMLInputElement>("#workout-prep-duration");
const setupDurationInput = requireElement<HTMLInputElement>("#workout-setup-duration");
const speechCheckbox = requireElement<HTMLInputElement>("#workout-speech");
const startButton = requireElement<HTMLButtonElement>("#workout-start");
const pauseButton = requireElement<HTMLButtonElement>("#workout-pause");
const resumeButton = requireElement<HTMLButtonElement>("#workout-resume");
const resetButton = requireElement<HTMLButtonElement>("#workout-reset");
const repNumberOutput = requireElement<HTMLParagraphElement>("#workout-rep-number");
const phaseOutput = requireElement<HTMLHeadingElement>("#workout-phase");
const clockOutput = requireElement<HTMLElement>("#workout-clock");
const repetitionOutput = requireElement<HTMLParagraphElement>("#workout-repetition");
const progressOutput = requireElement<HTMLDivElement>("#workout-progress");
const countdownOutput = requireElement<HTMLParagraphElement>("#workout-countdown");
const announcementOutput = requireElement<HTMLParagraphElement>("#workout-announcement");
const shareUrlInput = requireElement<HTMLInputElement>("#workout-settings-url");
const copyUrlButton = requireElement<HTMLButtonElement>("#workout-copy-url");
const shareStatus = requireElement<HTMLParagraphElement>("#workout-share-status");

const durationPattern = /^([0-5]\d):([0-5]\d)$/;
const speechSupported =
  "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

if (!speechSupported) {
  speechCheckbox.checked = false;
  speechCheckbox.disabled = true;
}

let speechPreference = speechCheckbox.checked;
let state: TimerState = "ready";
let phases: Phase[] = [];
let phaseIndex = 0;
let phaseEndsAt = 0;
let pausedRemainingMilliseconds = 0;
let lastCountdown: number | null = null;
let animationFrameId: number | null = null;

function formatTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function secondsFromValue(value: string) {
  const match = durationPattern.exec(value);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function readDuration(input: HTMLInputElement, canSkip: boolean) {
  input.setCustomValidity("");
  const durationSeconds = secondsFromValue(input.value);
  if (durationSeconds === null) return null;
  if (durationSeconds === 0 && canSkip) return 0;
  if (durationSeconds === 0) {
    input.setCustomValidity("Enter a duration greater than zero.");
    return null;
  }

  return durationSeconds;
}

function getCurrentSettings(): TimerSettings | null {
  const reps = repsInput.valueAsNumber;
  const workSeconds = secondsFromValue(workDurationInput.value);
  const prepSeconds = secondsFromValue(prepDurationInput.value);
  const setupSeconds = secondsFromValue(setupDurationInput.value);
  if (
    !Number.isInteger(reps) ||
    reps < Number(repsInput.min) ||
    reps > Number(repsInput.max) ||
    workSeconds === null ||
    workSeconds === 0 ||
    prepSeconds === null ||
    setupSeconds === null
  ) {
    return null;
  }
  return { reps, workSeconds, prepSeconds, setupSeconds, speech: speechPreference };
}

/** Fills the form with whichever settings are given */
function applySettings(values: Partial<TimerSettings>) {
  if (values.reps !== undefined) repsInput.value = String(values.reps);
  if (values.workSeconds !== undefined) workDurationInput.value = formatTime(values.workSeconds);
  if (values.prepSeconds !== undefined) prepDurationInput.value = formatTime(values.prepSeconds);
  if (values.setupSeconds !== undefined) {
    setupDurationInput.value = formatTime(values.setupSeconds);
  }
  if (values.speech !== undefined) {
    speechPreference = values.speech;
    if (speechSupported) speechCheckbox.checked = speechPreference;
  }
}

/**
 * Applies remembered settings, then any from a session link, and remembers the result.
 * Returns whether the link held invalid settings.
 */
function restoreSettings() {
  const saved = loadSavedQuery(() => window.localStorage);
  applySettings(parseSettings(new URLSearchParams(saved)).settings);

  const link = parseSettings(new URL(window.location.href).searchParams);
  applySettings(link.settings);
  if (Object.keys(link.settings).length > 0) {
    console.debug("[workout timer] applied a session link", link.settings);
    const session = getCurrentSettings();
    if (session) saveQuery(() => window.localStorage, session);
  }
  return link.invalid;
}

/** Removes a session link's settings from the address, once they no longer match the form */
function resetAddress() {
  const url = new URL(window.location.href);
  const reset = withoutSettings(url);
  if (reset.search !== url.search) window.history.replaceState(null, "", reset);
}

/** Shows the session link for the current settings, leaving the address alone */
function showSessionLink(session: TimerSettings) {
  const url = withSettings(new URL(window.location.href), session);
  shareUrlInput.value = url.href;
  return url;
}

function validateSettingsForUrl() {
  const workSeconds = readDuration(workDurationInput, false);
  const prepSeconds = readDuration(prepDurationInput, true);
  const setupSeconds = readDuration(setupDurationInput, true);
  if (!form.reportValidity() || workSeconds === null || prepSeconds === null || setupSeconds === null) {
    return null;
  }

  return {
    reps: repsInput.valueAsNumber,
    workSeconds,
    prepSeconds,
    setupSeconds,
    speech: speechPreference,
  };
}

function speakCue(text: string) {
  if (!speechSupported || !speechCheckbox.checked) return;

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = document.documentElement.lang || "en-US";
  window.speechSynthesis.speak(utterance);
}

function currentPhaseMessage(phase: Phase, reps: number) {
  if (phase.type === "prep") return `Get ready for ${reps} reps.`;
  if (phase.type === "work") return `Work, rep ${phase.rep} of ${reps}.`;
  return `Rest between reps ${phase.rep} and ${phase.rep + 1}.`;
}

/** The large rep number: "2" during work, "1-2" during rest, blank during prep */
function repNumber(phase: Phase) {
  if (phase.type === "prep") return "";
  if (phase.type === "work") return String(phase.rep);
  return `${phase.rep}-${phase.rep + 1}`;
}

/** The spoken name of a work or rest phase, e.g. "work 2" or "rest" */
function phaseCue(phase: Phase) {
  return phase.type === "work" ? `work ${phase.rep}` : phase.type;
}

function displayPhase(shouldAnnounce: boolean, reps: number) {
  const phase = phases[phaseIndex];
  phaseOutput.textContent =
    phase.type === "prep" ? "Prep" : phase.type === "work" ? "Work" : "Rest";
  repetitionOutput.textContent = currentPhaseMessage(phase, reps);
  repNumberOutput.textContent = repNumber(phase);
  announcementOutput.textContent = currentPhaseMessage(phase, reps);

  if (!shouldAnnounce || phase.type === "prep") return;

  if (phase.durationSeconds <= 3 && speechCheckbox.checked) {
    const countdown = Math.ceil(Math.max(0, phaseEndsAt - Date.now()) / 1000);
    speakCue(`${phaseCue(phase)}, ${countdown}`);
    lastCountdown = countdown;
  } else {
    speakCue(phaseCue(phase));
  }
}

function stopAnimation() {
  if (animationFrameId === null) return;
  window.cancelAnimationFrame(animationFrameId);
  animationFrameId = null;
}

function setProgress(ratio: number) {
  const progress = Math.min(1, Math.max(0, ratio));
  progressOutput.style.setProperty("--workout-progress-angle", `${progress * 360}deg`);
  const percent = String(Math.round(progress * 100));
  if (progressOutput.getAttribute("aria-valuenow") !== percent) {
    progressOutput.setAttribute("aria-valuenow", percent);
  }
}

function stopSpeech() {
  if (speechSupported) window.speechSynthesis.cancel();
}

function completeWorkout(reps: number) {
  stopAnimation();
  state = "complete";
  settings.disabled = false;
  startButton.hidden = false;
  pauseButton.hidden = true;
  resumeButton.hidden = true;
  resetButton.hidden = true;
  phaseOutput.textContent = "Workout done";
  clockOutput.textContent = "00:00";
  repetitionOutput.textContent = `Completed ${reps} reps.`;
  repNumberOutput.textContent = "";
  setProgress(1);
  countdownOutput.textContent = "";
  announcementOutput.textContent = `Workout done. ${reps} reps completed.`;
  speakCue("workout done");
}

function updateTimer(reps: number) {
  if (state !== "running") return;

  const now = Date.now();
  while (now >= phaseEndsAt) {
    const nextPhaseIndex = phaseIndex + 1;
    if (nextPhaseIndex >= phases.length) {
      completeWorkout(reps);
      return;
    }

    const nextPhaseStart = phaseEndsAt;
    phaseIndex = nextPhaseIndex;
    const phase = phases[phaseIndex];
    phaseEndsAt = nextPhaseStart + phase.durationSeconds * 1000;
    lastCountdown = null;
    displayPhase(now < phaseEndsAt, reps);
  }

  const phase = phases[phaseIndex];
  const remainingMilliseconds = Math.max(0, phaseEndsAt - now);
  const remainingSeconds = Math.ceil(remainingMilliseconds / 1000);
  const formattedTime = formatTime(remainingSeconds);
  if (clockOutput.textContent !== formattedTime) clockOutput.textContent = formattedTime;
  setProgress(1 - remainingMilliseconds / (phase.durationSeconds * 1000));

  if (remainingSeconds > 0 && remainingSeconds <= 3) {
    const countdown = String(remainingSeconds);
    if (countdownOutput.textContent !== countdown) countdownOutput.textContent = countdown;
    if (lastCountdown !== remainingSeconds) {
      lastCountdown = remainingSeconds;
      speakCue(countdown);
    }
  } else if (countdownOutput.textContent !== "") {
    countdownOutput.textContent = "";
  }
}

function buildPhases(reps: number, workSeconds: number, prepSeconds: number, setupSeconds: number) {
  const session: Phase[] = [];

  if (prepSeconds > 0) {
    session.push({ type: "prep", durationSeconds: prepSeconds, rep: 0 });
  }

  for (let rep = 1; rep <= reps; rep++) {
    session.push({ type: "work", durationSeconds: workSeconds, rep });
    if (rep < reps && setupSeconds > 0) {
      session.push({ type: "rest", durationSeconds: setupSeconds, rep });
    }
  }

  return session;
}

function runAnimationFrame(reps: number) {
  animationFrameId = null;
  updateTimer(reps);
  if (state === "running") {
    animationFrameId = window.requestAnimationFrame(() => runAnimationFrame(reps));
  }
}

function resetTimer() {
  stopAnimation();
  stopSpeech();
  state = "ready";
  phases = [];
  phaseIndex = 0;
  phaseEndsAt = 0;
  pausedRemainingMilliseconds = 0;
  lastCountdown = null;
  settings.disabled = false;
  startButton.hidden = false;
  pauseButton.hidden = true;
  resumeButton.hidden = true;
  resetButton.hidden = true;
  phaseOutput.textContent = "Ready";
  clockOutput.textContent = "00:00";
  repetitionOutput.textContent = "";
  repNumberOutput.textContent = "";
  setProgress(0);
  countdownOutput.textContent = "";
  announcementOutput.textContent = "Ready.";
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const workSeconds = readDuration(workDurationInput, false);
  const prepSeconds = readDuration(prepDurationInput, true);
  const setupSeconds = readDuration(setupDurationInput, true);
  if (!form.reportValidity() || workSeconds === null || prepSeconds === null || setupSeconds === null) {
    return;
  }

  const reps = repsInput.valueAsNumber;
  phases = buildPhases(reps, workSeconds, prepSeconds, setupSeconds);
  phaseIndex = 0;
  pausedRemainingMilliseconds = 0;
  lastCountdown = null;
  state = "running";
  settings.disabled = true;
  startButton.hidden = true;
  pauseButton.hidden = false;
  resumeButton.hidden = true;
  resetButton.hidden = false;

  const phase = phases[phaseIndex];
  phaseEndsAt = Date.now() + phase.durationSeconds * 1000;
  displayPhase(true, reps);
  updateTimer(reps);
  if (state === "running") {
    animationFrameId = window.requestAnimationFrame(() => runAnimationFrame(reps));
  }
});

pauseButton.addEventListener("click", () => {
  updateTimer(repsInput.valueAsNumber);
  if (state !== "running") return;

  pausedRemainingMilliseconds = Math.max(0, phaseEndsAt - Date.now());
  state = "paused";
  stopAnimation();
  stopSpeech();
  pauseButton.hidden = true;
  resumeButton.hidden = false;
  announcementOutput.textContent = "Workout paused.";
});

resumeButton.addEventListener("click", () => {
  state = "running";
  phaseEndsAt = Date.now() + pausedRemainingMilliseconds;
  pauseButton.hidden = false;
  resumeButton.hidden = true;
  announcementOutput.textContent = "Workout resumed.";
  updateTimer(repsInput.valueAsNumber);
  if (state === "running") {
    animationFrameId = window.requestAnimationFrame(() => runAnimationFrame(repsInput.valueAsNumber));
  }
});

resetButton.addEventListener("click", resetTimer);

form.addEventListener("input", () => {
  if (speechSupported) speechPreference = speechCheckbox.checked;
  const session = getCurrentSettings();
  if (!session) return;
  saveQuery(() => window.localStorage, session);
  resetAddress();
  showSessionLink(session);
});

copyUrlButton.addEventListener("click", async () => {
  const session = validateSettingsForUrl();
  if (!session) {
    shareStatus.textContent = "Correct the session settings before copying the URL.";
    return;
  }

  const url = showSessionLink(session);
  if (!navigator.clipboard?.writeText) {
    shareUrlInput.focus();
    shareUrlInput.select();
    shareStatus.textContent = "Clipboard access is unavailable; copy the selected URL manually.";
    return;
  }

  try {
    await navigator.clipboard.writeText(url.href);
    shareStatus.textContent = "URL copied.";
  } catch {
    shareUrlInput.focus();
    shareUrlInput.select();
    shareStatus.textContent = "Clipboard access failed; copy the selected URL manually.";
  }
});

if (restoreSettings()) {
  shareStatus.textContent = "Some saved settings were invalid and ignored.";
}
const restored = getCurrentSettings();
if (restored) showSessionLink(restored);
