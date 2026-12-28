import { notFound } from "next/navigation";

import { isStudiesEnabled } from "./flag";
import { loadStudies, type Study } from "./load";

/** The study at this address, or the not-found page. Every study is hidden while the flag is off. */
export function findStudy(slug: string): Study {
  if (!isStudiesEnabled()) notFound();
  const study = loadStudies().find((s) => s.meta.slug === slug);
  if (!study) notFound();
  return study;
}
