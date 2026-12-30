"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { parsePlace, placeCookie } from "@/lib/studies/place";
import { STEPS } from "@/lib/studies/steps";
import { parseView, STUDY_VIEW_COOKIE } from "@/lib/studies/view";

const ONE_YEAR = 60 * 60 * 24 * 365;
const SESSION_PATH = /^\/studies\/([a-z0-9-]+)\/([a-z0-9-]+)$/;

/**
 * Keep the reader's choice of view in a cookie and reopen the session at the same section, with the
 * saved Look Closer question. A form action, so it works without JavaScript. Secure only over https.
 */
export async function setStudyView(data: FormData): Promise<void> {
  const view = parseView(data.get("view"));
  const path = String(data.get("path"));
  const [, study, session] = SESSION_PATH.exec(path) ?? [];
  if (!view || !study) return;
  const secure = (await headers()).get("x-forwarded-proto") === "https";
  (await cookies()).set(STUDY_VIEW_COOKIE, view, {
    path: "/",
    sameSite: "lax",
    secure,
    maxAge: ONE_YEAR,
  });

  const jar = await cookies();
  const saved = parsePlace(jar.get(placeCookie(study))?.value, [session]);
  // From the intro there is no section: one page still opens at the saved one.
  const from = String(data.get("at")) || (view === "page" ? (saved?.section ?? "") : "");
  // Go Deeper sits under Pray in the step view.
  const at = view === "steps" && from === "go-deeper" ? "pray" : from;
  const known = at === "go-deeper" || STEPS.some((s) => s.id === at);
  if (!known) redirect(path);
  if (view === "page") redirect(`${path}#${at}`);
  const q = at === "look-closer" && saved?.section === at ? saved.q : 0;
  redirect(`${path}?step=${at}${q > 0 ? `&q=${q + 1}` : ""}`);
}
