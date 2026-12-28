/** Invented study content in the real files' shape. */
export const HEADINGS = [
  "The Lineup",
  "Read It",
  "Conditions",
  "Look Closer",
  "The Word",
  "Paddle Out",
  "Pray",
  "Go Deeper",
  "For groups",
];

export function sessionSource(
  id: string,
  { n = "1", set = 1, next = "", extra = "", headings = HEADINGS } = {},
): string {
  const header = [
    `id: ${id}`,
    `n: "${n}"`,
    `set: ${set}`,
    `title: "Title ${n}"`,
    `passage: "Mark ${n}:1–5"`,
    `keyVerse: { ref: "Mark ${n}:2", text: "An invented verse" }`,
    `step: "Do one thing."`,
    `minutes: "15 to 20"`,
    next && `next: ${next}`,
    extra,
  ];
  const body = headings.map((h) => `## ${h}\n\nText for ${h}.`).join("\n\n");
  return `---\n${header.filter(Boolean).join("\n")}\n---\n\n${body}\n`;
}

export const STUDY_YML = `
slug: a-study
title: A Study
subtitle: From the water
book: Mark
tagline: Short sessions.
description: An invented study.
anchorVerse: { ref: "Mark 1:1", text: "An invented anchor" }
minutes: 15 to 20
translation: ESV
author: H
sets:
  - { n: 1, title: First, blurb: Start here., sessions: [session-01, session-02] }
sessions:
  - { id: session-01, n: "1", title: Title 1, passage: Mark 1 }
  - { id: session-02, n: "2", title: Title 2, passage: Mark 2 }
`;
