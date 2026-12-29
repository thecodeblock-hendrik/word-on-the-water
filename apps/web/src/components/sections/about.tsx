import { PlaceholderText } from "@/components/placeholder-text";
import { sectionHeading, sectionSpace, sectionWrap } from "@/components/sections/styles";
import { about } from "@/content/landing";

/** Why the ministry exists, beside who it is for. */
export function About() {
  return (
    <section id="about" aria-labelledby="about-h" className={`${sectionSpace} max-md:pb-6`}>
      <div className={`${sectionWrap} grid items-center gap-10 md:grid-cols-2`}>
        <div className="grid max-w-[62ch] gap-[18px]">
          <h2 id="about-h" className={sectionHeading}>
            {about.heading}
          </h2>
          {about.paragraphs.map((paragraph) => (
            <p key={paragraph} className="font-serif">
              <PlaceholderText>{paragraph}</PlaceholderText>
            </p>
          ))}
          <p className="font-serif">
            {about.closing.before}
            <a
              href={about.closing.link.href}
              className="text-accent-ink underline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-accent"
            >
              {about.closing.link.label}
            </a>
            {about.closing.after}
          </p>
        </div>
        <dl aria-label="Who this is for" className="grid">
          {about.who.map(({ term, description }) => (
            <div
              key={term}
              className="grid gap-1.5 border-t-[3px] border-ink py-6 max-md:last:pb-0"
            >
              <dt className="font-display text-[1.7rem] font-bold uppercase leading-none tracking-[.02em]">
                {term}
              </dt>
              <dd className="m-0 text-muted">{description}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
