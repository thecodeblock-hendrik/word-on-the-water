import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { GuideNotice, GuideSession } from "@/components/study/guide";
import { findStudy } from "@/lib/studies/find";

type Props = { params: Promise<{ slug: string; session: string }> };

async function find({ params }: Props) {
  const { slug, session: id } = await params;
  const study = findStudy(slug);
  const session = study.sessions.find((s) => s.meta.id === id);
  if (!session) notFound();
  return { study, session };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { session } = await find(props);
  return { title: `Group guide: ${session.meta.title}`, robots: { index: false } };
}

/** The page a session's group guide PDF is printed from. Not linked. */
export default async function SessionGuidePage(props: Props) {
  const { study, session } = await find(props);
  return (
    <div data-guide data-own-credit className="mx-auto max-w-[700px] space-y-6 px-4 py-6">
      <h1 className="sr-only">Group guide</h1>
      <GuideSession study={study} session={session} />
      <GuideNotice />
    </div>
  );
}
