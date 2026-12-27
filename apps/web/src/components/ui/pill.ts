/**
 * The round buttons of the landing page and header. Kept apart from button.tsx, which browser
 * components import: these are used by server components only, so they add no JavaScript.
 */
export function pillClasses(): string {
  return "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-accent px-5 py-3 font-ui text-[15px] font-bold leading-tight text-on-accent transition-[filter] duration-150 ease-out hover:brightness-110";
}

/** The large two-line button: light on the navy phone hero, dark on the orange one from md. */
export function punchClasses(): string {
  return "inline-flex min-h-[4.75rem] items-center gap-4 rounded-full bg-on-deep text-deep py-2 pl-7 pr-2 text-left font-display text-[1.35rem] font-bold uppercase leading-[1.05] tracking-[.03em] transition-[filter] duration-150 ease-out hover:brightness-105 md:bg-on-accent md:text-on-deep max-[389px]:gap-3 max-[389px]:pl-[22px] max-[374px]:pl-5 max-[374px]:text-[1.1rem]";
}

/** The quieter round button beside it, in the colour of the text around it. */
export function pillOutlineClasses(): string {
  return "inline-flex min-h-12 items-center justify-center rounded-full border-2 border-current px-5 font-ui text-base font-bold leading-tight transition-[filter] duration-150 ease-out hover:brightness-110";
}

/** The round arrow at the end of the large button. */
export function punchArrowClasses(): string {
  return "grid size-[3.625rem] flex-none place-items-center rounded-full bg-accent text-on-accent md:bg-on-deep md:text-deep";
}
