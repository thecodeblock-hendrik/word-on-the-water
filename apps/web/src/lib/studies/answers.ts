/**
 * The reader's answers. They can reveal religious belief, so they stay in this browser's
 * localStorage and are never sent anywhere (ADR 0015). Storage can be blocked, full or hold
 * something else, so every call is guarded.
 */
const CHANGED = "wotw:study-answers";

const key = (study: string) => `wotw-study-answers:${study}`;

export function readAnswers(study: string): Record<string, string> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key(study)) ?? "{}");
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return {};
    return Object.fromEntries(Object.entries(saved).filter(([, v]) => typeof v === "string"));
  } catch {
    return {};
  }
}

function write(change: () => void): boolean {
  try {
    change();
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(CHANGED));
  return true;
}

/** False when the answer could not be kept. */
export const saveAnswer = (study: string, id: string, text: string) =>
  write(() =>
    localStorage.setItem(key(study), JSON.stringify({ ...readAnswers(study), [id]: text })),
  );

export const deleteAnswers = (study: string) => write(() => localStorage.removeItem(key(study)));

export function subscribeAnswers(onChange: () => void): () => void {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener("storage", onChange);
  };
}
