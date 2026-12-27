import { Beliefs } from "@/components/sections/beliefs";
import { Founder } from "@/components/sections/founder";
import { sectionSpace, sectionWrap } from "@/components/sections/styles";

/** Statement of faith beside the writer's introduction. */
export function BeliefsFounder() {
  return (
    <section aria-label="Beliefs and founder" className={sectionSpace}>
      <div className={`${sectionWrap} grid gap-12 lg:grid-cols-2 lg:gap-14`}>
        <Beliefs />
        <Founder />
      </div>
    </section>
  );
}
