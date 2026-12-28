/** How a session is read: one step at a time, or all on one page. */
export type StudyView = "steps" | "page";

export const STUDY_VIEW_COOKIE = "study-view";

export function parseView(value: unknown): StudyView | undefined {
  return value === "steps" || value === "page" ? value : undefined;
}
