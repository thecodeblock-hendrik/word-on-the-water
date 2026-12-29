import { phoneInset, sectionHeading } from "@/components/sections/styles";
import { beliefs } from "@/content/landing";

/** Short statement of faith. Pass fullStatementHref once a full statement exists. */
export function Beliefs({ fullStatementHref }: { fullStatementHref?: string }) {
  return (
    // On phones a dark band of its own, with the points numbered.
    <div
      id="believe"
      className={`grid content-start gap-3 max-md:bg-deep max-md:py-10 max-md:text-on-deep ${phoneInset}`}
    >
      <h2 className={sectionHeading}>{beliefs.heading}</h2>
      <ul role="list" className="m-0 mt-4 grid list-none p-0 max-md:[counter-reset:point]">
        {beliefs.points.map((point) => (
          <li
            key={point}
            className="border-b border-line py-4 text-[1.15rem] max-md:grid max-md:grid-cols-[auto_minmax(0,1fr)] max-md:gap-3.5 max-md:border-on-deep/20 max-md:[counter-increment:point] max-md:before:font-display max-md:before:text-[1.7rem] max-md:before:font-bold max-md:before:leading-[1.1] max-md:before:text-accent-on-deep max-md:before:content-[counter(point)]"
          >
            {point}
          </li>
        ))}
      </ul>
      {fullStatementHref ? (
        <p className="mt-3">
          <a
            href={fullStatementHref}
            className="text-accent-ink underline max-md:text-accent-on-deep"
          >
            Read our full statement of faith
          </a>
        </p>
      ) : null}
    </div>
  );
}
