import { guideFile, PAPERS } from "@/lib/studies/guide-names";

const labels = { a4: "A4", letter: "US Letter" } as const;

/** The group guide to download, in both paper sizes. `name` is a session id or "study". */
export function GuideLinks({ study, name }: { study: string; name: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2 font-ui text-sm">
      <span className="basis-full font-semibold sm:basis-auto">
        {name === "study" ? "Group guide for the whole study (PDF)" : "Group guide (PDF)"}
      </span>
      {PAPERS.map((paper) => (
        <a
          key={paper}
          href={`/studies/${study}/downloads/${guideFile(study, name, paper)}`}
          download
          className="inline-flex min-h-11 items-center rounded-full border border-line px-4 font-semibold hover:border-accent"
        >
          {labels[paper]}
        </a>
      ))}
    </div>
  );
}
