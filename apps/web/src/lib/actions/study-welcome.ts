"use server";

import { cookies, headers } from "next/headers";

import { LATER_COOKIE } from "@/lib/studies/welcomed";

/**
 * Put the study's welcome away until the browser is closed: a cookie with no expiry. A form action,
 * so it works without JavaScript.
 */
export async function dismissWelcome(): Promise<void> {
  const secure = (await headers()).get("x-forwarded-proto") === "https";
  (await cookies()).set(LATER_COOKIE, "1", { path: "/", sameSite: "lax", secure });
}
