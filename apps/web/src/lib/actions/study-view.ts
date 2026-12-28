"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { STEPS } from "@/lib/studies/steps";
import { parseView, STUDY_VIEW_COOKIE } from "@/lib/studies/view";

const ONE_YEAR = 60 * 60 * 24 * 365;
const SESSION_PATH = /^\/studies\/[a-z0-9-]+\/[a-z0-9-]+$/;

/**
 * Keep the reader's choice of view in a cookie and reopen the session at the same section. A form
 * action, so it works without JavaScript. Secure only over https.
 */
export async function setStudyView(data: FormData): Promise<void> {
  const view = parseView(data.get("view"));
  const path = String(data.get("path"));
  if (!view || !SESSION_PATH.test(path)) return;
  const secure = (await headers()).get("x-forwarded-proto") === "https";
  (await cookies()).set(STUDY_VIEW_COOKIE, view, {
    path: "/",
    sameSite: "lax",
    secure,
    maxAge: ONE_YEAR,
  });

  // Go Deeper sits under Pray in the step view.
  const at = data.get("at") === "go-deeper" ? "pray" : String(data.get("at"));
  const known = STEPS.some((s) => s.id === at);
  if (!known) redirect(path);
  redirect(view === "page" ? `${path}#${at}` : `${path}?step=${at}`);
}
