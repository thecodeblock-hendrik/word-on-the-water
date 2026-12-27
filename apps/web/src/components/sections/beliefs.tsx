import { sectionHeading } from "@/components/sections/styles";
import { beliefs } from "@/content/landing";

/** Short statement of faith. Pass fullStatementHref once a full statement exists. */
export function Beliefs({ fullStatementHref }: { fullStatementHref?: string }) {
  return (
    <div id="believe" className="grid content-start gap-3">
      <h2 className={sectionHeading}>{beliefs.heading}</h2>
      <ul role="list" className="m-0 mt-4 grid list-none p-0">
        {beliefs.points.map((point) => (
          <li key={point} className="border-b border-line py-4 text-[1.15rem]">
            {point}
          </li>
        ))}
      </ul>
      {fullStatementHref ? (
        <p className="mt-3">
          <a href={fullStatementHref} className="text-accent-ink underline">
            Read our full statement of faith
          </a>
        </p>
      ) : null}
    </div>
  );
}
