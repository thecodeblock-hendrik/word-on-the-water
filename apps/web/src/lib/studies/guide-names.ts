/** The paper sizes every group guide comes in. */
export const PAPERS = ["a4", "letter"] as const;

/** The name of the guide for the whole study, beside the session ids. */
export const WHOLE_STUDY = "study";

export const guideFile = (slug: string, name: string, paper: (typeof PAPERS)[number]) =>
  `${slug}-${name}-${paper}.pdf`;
