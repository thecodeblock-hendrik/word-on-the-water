/** The column every landing section sits in, clear of a notched screen's edges. */
export const sectionWrap =
  "mx-auto max-w-[1180px] pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))]";

/** The large heading that opens a landing section. */
export const sectionHeading =
  "text-balance font-display text-[clamp(2.7rem,7vw,5.5rem)] font-bold uppercase leading-[.95]";

export const sectionSpace = "py-12 md:py-[72px]";

/* On phones a section's blocks run edge to edge, so each block insets its own content. */
export const phoneEdgeToEdge = "max-md:pl-0 max-md:pr-0";
export const phoneInset =
  "max-md:pl-[max(1.25rem,env(safe-area-inset-left))] max-md:pr-[max(1.25rem,env(safe-area-inset-right))]";
