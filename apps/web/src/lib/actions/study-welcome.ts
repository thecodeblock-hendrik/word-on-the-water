"use server";

import { cookies, headers } from "next/headers";

import { WELCOMED_COOKIE } from "@/lib/studies/welcomed";

/** Put the study's welcome away. A form action, so it works without JavaScript. */
export async function dismissWelcome(): Promise<void> {
  const secure = (await headers()).get("x-forwarded-proto") === "https";
  (await cookies()).set(WELCOMED_COOKIE, "1", {
    path: "/",
    sameSite: "lax",
    secure,
    maxAge: 60 * 60 * 24 * 365,
  });
}
