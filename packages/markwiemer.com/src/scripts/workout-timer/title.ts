/** @file Names the workout timer's phases for its display. */

export type PhaseType = "prep" | "work" | "rest";

/** The visible title of a phase: "Prepare", "Work 2", or "Rest 2-3" between reps 2 and 3 */
export function phaseTitle({ type, rep }: { type: PhaseType; rep: number }) {
  if (type === "prep") return "Prepare";
  if (type === "work") return `Work ${rep}`;
  return `Rest ${rep}-${rep + 1}`;
}

/** The visible title once the final rep ends, e.g. "Completed 18" */
export function completedTitle(reps: number) {
  return `Completed ${reps}`;
}
