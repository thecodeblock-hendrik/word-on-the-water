import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { notFound } from "next/navigation";

import { findStudy } from "@/lib/studies/find";
import { guideFiles } from "@/lib/studies/guides";
import { STUDIES_DIR } from "@/lib/studies/load";

/** A group guide, sent as a download. Only the names a study should have are ever read. */
export async function GET(
  _: Request,
  { params }: { params: Promise<{ slug: string; file: string }> },
) {
  const { slug, file } = await params;
  const study = findStudy(slug);
  if (!guideFiles(study).includes(file)) notFound();
  const path = join(/* turbopackIgnore: true */ STUDIES_DIR, study.meta.slug, "downloads", file);
  return new Response(await readFile(path), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${file}"`,
      "X-Robots-Tag": "noindex",
    },
  });
}
