import { z } from "zod";

/** The body sections of a session file, in order. */
export const SECTIONS = [
  "The Lineup",
  "Read It",
  "Conditions",
  "Look Closer",
  "The Word",
  "Paddle Out",
  "Pray",
  "Go Deeper",
  "For groups",
] as const;

const text = z.string().min(1);
const sessionId = z.string().regex(/^session-\d{2}[ab]?$/);
const quote = z.strictObject({ ref: text, text });

/** study.yml. Unknown fields are rejected to catch typos. */
export const studySchema = z.strictObject({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  title: text,
  subtitle: text,
  book: text,
  tagline: text,
  description: text.max(160),
  anchorVerse: quote,
  minutes: text,
  translation: text,
  author: text,
  sets: z
    .array(
      z.strictObject({
        n: z.number().int(),
        title: text,
        blurb: text,
        sessions: z.array(sessionId),
      }),
    )
    .min(1),
  sessions: z.array(z.strictObject({ id: sessionId, n: text, title: text, passage: text })).min(1),
});

/** The header block of a session file. */
export const sessionSchema = z.strictObject({
  id: sessionId,
  n: text,
  set: z.number().int(),
  title: text,
  passage: text,
  keyVerse: quote,
  step: text,
  minutes: text,
  next: sessionId.optional(),
  relatedDevotional: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
});

export type StudyMeta = z.infer<typeof studySchema>;
export type SessionMeta = z.infer<typeof sessionSchema>;
