"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { findStudy } from "@/lib/studies/find";
import { progressCookie } from "@/lib/studies/progress";
import { savedProgress } from "@/lib/studies/saved-progress";

const ONE_YEAR = 60 * 60 * 24 * 365;

/** Tick a session off and show its completion screen. A form action, so it works without JavaScript. */
export async function markSessionDone(data: FormData): Promise<void> {
  const study = findStudy(String(data.get("study")));
  const id = String(data.get("session"));
  if (!study.sessions.some((s) => s.meta.id === id)) return;

  const done = new Set([...(await savedProgress(study)), id]);
  const secure = (await headers()).get("x-forwarded-proto") === "https";
  (await cookies()).set(progressCookie(study.meta.slug), [...done].join("."), {
    path: "/",
    sameSite: "lax",
    secure,
    maxAge: ONE_YEAR,
  });
  redirect(`/studies/${study.meta.slug}/${id}?step=done`);
}
