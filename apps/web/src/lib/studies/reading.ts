/** How far down the page a section's top may be and still count as the one being read. */
const READING_LINE = 160;

/** The section being read on the one-page view, or "" above the first. */
export function sectionOnScreen(): string {
  const passed = [...document.querySelectorAll("section[id]:not([hidden])")].filter(
    (section) => section.getBoundingClientRect().top <= READING_LINE,
  );
  return passed.at(-1)?.id ?? "";
}
