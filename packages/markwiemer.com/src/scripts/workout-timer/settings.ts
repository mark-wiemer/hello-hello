/**
 * @file Workout timer settings: how they're written to a session link and to storage.
 * Both use the same query string, so one parser reads either.
 */

/** Everything the user can set for a session */
export interface TimerSettings {
  prepSeconds: number;
  reps: number;
  /** Rest between reps */
  setupSeconds: number;
  speech: boolean;
  workSeconds: number;
}

/** Where the timer remembers the latest settings */
export const STORAGE_KEY = "workout-timer-settings";

/** The query parameter for each numeric setting, with its allowed range */
const NUMBERS = [
  { key: "reps", max: 100, min: 1, parameter: "reps" },
  { key: "workSeconds", max: 3599, min: 1, parameter: "work" },
  { key: "prepSeconds", max: 3599, min: 0, parameter: "prep" },
  { key: "setupSeconds", max: 3599, min: 0, parameter: "setup" },
] as const;

/** Every query parameter that holds a setting */
const PARAMETERS = [...NUMBERS.map(({ parameter }) => parameter), "speech"];

/** Writes settings as a query string */
export function toQuery(settings: TimerSettings) {
  const query = new URLSearchParams();
  for (const { key, parameter } of NUMBERS) query.set(parameter, String(settings[key]));
  query.set("speech", settings.speech ? "1" : "0");
  return query.toString();
}

/** Reads the valid settings in a query, and reports whether any were invalid */
export function parseSettings(query: URLSearchParams) {
  const settings: Partial<TimerSettings> = {};
  let invalid = false;

  for (const { key, max, min, parameter } of NUMBERS) {
    const text = query.get(parameter);
    if (text === null) continue;
    // Digits only, so that Number() can't accept "1e2", " 5", or "0x10"
    const value = /^\d+$/.test(text) ? Number(text) : NaN;
    if (value >= min && value <= max) settings[key] = value;
    else invalid = true;
  }

  const speech = query.get("speech");
  if (speech === "0" || speech === "1") settings.speech = speech === "1";
  else if (speech !== null) invalid = true;

  return { invalid, settings };
}

/** A copy of the address without any settings */
export function withoutSettings(address: URL) {
  const url = new URL(address);
  for (const parameter of PARAMETERS) url.searchParams.delete(parameter);
  return url;
}

/** A session link: a copy of the address that carries the settings */
export function withSettings(address: URL, settings: TimerSettings) {
  const url = withoutSettings(address);
  for (const [parameter, value] of new URLSearchParams(toQuery(settings))) {
    url.searchParams.set(parameter, value);
  }
  return url;
}

/** The remembered query, or "" when there is none or the browser blocks storage */
export function loadSavedQuery(getStore: () => Pick<Storage, "getItem">) {
  try {
    return getStore().getItem(STORAGE_KEY) ?? "";
  } catch (error) {
    console.debug("[workout timer] could not read saved settings", error);
    return "";
  }
}

/** Remembers the settings, if the browser allows it */
export function saveQuery(getStore: () => Pick<Storage, "setItem">, settings: TimerSettings) {
  try {
    getStore().setItem(STORAGE_KEY, toQuery(settings));
  } catch (error) {
    console.debug("[workout timer] could not save settings", error);
  }
}
