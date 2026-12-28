import { study } from "../../content/study.ts";

/** The id of a section in the page, also used as its name in the address. */
export const sectionId = (heading: string) => heading.toLowerCase().replaceAll(" ", "-");

export const STEPS = study.steps.map((step) => ({ ...step, id: sectionId(step.name) }));

const LOOK_CLOSER = STEPS.findIndex((s) => s.id === "look-closer");

/** A step of a session, and the Look Closer question (0 on every other step). */
export type Place = { step: number; q: number };

/** The place named in the address, or null for the session's intro. */
export function placeAt(
  step: string | undefined,
  q: string | undefined,
  questions: number,
): Place | null {
  const at = STEPS.findIndex((s) => s.id === step);
  if (at < 0) return null;
  const asked = at === LOOK_CLOSER ? Number(q) || 1 : 1;
  return { step: at, q: Math.min(Math.max(asked, 1), questions) - 1 };
}

export function stepQuery({ step, q }: Place): string {
  return `?step=${STEPS[step].id}${q > 0 ? `&q=${q + 1}` : ""}`;
}

export function nextPlace({ step, q }: Place, questions: number): Place | null {
  if (step === LOOK_CLOSER && q < questions - 1) return { step, q: q + 1 };
  return step < STEPS.length - 1 ? { step: step + 1, q: 0 } : null;
}

export function previousPlace({ step, q }: Place, questions: number): Place | null {
  if (q > 0) return { step, q: q - 1 };
  if (step === 0) return null;
  return { step: step - 1, q: step - 1 === LOOK_CLOSER ? questions - 1 : 0 };
}
