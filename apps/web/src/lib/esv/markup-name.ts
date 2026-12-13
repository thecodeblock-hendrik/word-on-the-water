// Only names that look like markup are printed; anything else could be text.
const NAME = /^[A-Za-z][A-Za-z0-9_-]{0,39}$/;

/** A tag, class or attribute name that is safe to print, or "?". */
export const markupName = (value: string) => (NAME.test(value) ? value : "?");
