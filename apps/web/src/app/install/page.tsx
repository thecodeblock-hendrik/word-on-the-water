import type { Metadata } from "next";

import { Steps } from "@/components/install/steps";
import { install } from "@/content/install";

export const metadata: Metadata = {
  title: install.title,
  description: install.intro,
  alternates: { canonical: "/install" },
};

const heading = "font-display text-[1.4rem] font-semibold uppercase tracking-[.1em]";

/** How to add the site to a phone's home screen. The phone menu links here. */
export default function InstallPage() {
  return (
    <article className="mx-auto max-w-[1080px] py-10 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] md:py-16">
      <h1 className="font-display text-[clamp(2.2rem,7vw,3.4rem)] font-semibold uppercase leading-[1.05] tracking-[.03em] text-balance">
        {install.title}
      </h1>
      <div className="mt-6 grid max-w-[62ch] gap-4">
        <p>{install.intro}</p>
        <h2 className={heading}>{install.ios}</h2>
        <Steps steps={install.iosSteps} />
        <h2 className={heading}>{install.android}</h2>
        <Steps steps={install.androidSteps} />
      </div>
    </article>
  );
}
