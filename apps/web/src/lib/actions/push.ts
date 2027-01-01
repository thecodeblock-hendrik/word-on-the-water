"use server";

import { headers } from "next/headers";
import { z } from "zod";

import { apiFetch } from "@/lib/api-client";
import { removeSubscription, saveSubscription } from "@/lib/push/subscription";

const places = z.enum(["thank_you", "devotional", "menu", "notifications", "card"]);

/** Turns notifications on. A Server Action's arguments are checked, as anyone can send them. */
export async function savePush(subscription: unknown, source: z.infer<typeof places>) {
  const place = places.safeParse(source);
  if (!place.success) return false;
  return (await saveSubscription(subscription, place.data, await headers(), apiFetch)) === 200;
}

export async function removePush(endpoint: string) {
  await removeSubscription(String(endpoint), await headers(), apiFetch);
}
