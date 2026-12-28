import { studyBlocks } from "./blocks.ts";
import type { Session, Study } from "./load.ts";
import { sectionId } from "./steps.ts";

export const THINK = "**Think about it:**";

/** The key an answer is saved under: its session, section and place in the section. */
export const answerId = (session: string, section: string, part: string) =>
  `${session}:${section}:${part}`;

export type Question = { id: string; text: string };
export type QuestionGroup = { title: string; questions: Question[] };

const plain = (text: string) => text.replace(THINK, "").replaceAll("*", "").trim();

/** Every question of a session that has an answer box, as plain text. */
export function sessionQuestions({ meta, sections }: Session): Question[] {
  return sections
    .filter((s) => s.heading !== "For groups")
    .flatMap(({ heading, markdown }) => {
      const id = (part: string) => answerId(meta.id, sectionId(heading), part);
      return studyBlocks(markdown).flatMap((block, i) => {
        if (block.kind === "numbers") {
          return block.items.map((item, n) => ({ id: id(`${i}.${n}`), text: plain(item) }));
        }
        return "text" in block && block.text.startsWith(THINK)
          ? [{ id: id(`${i}`), text: plain(block.text) }]
          : [];
      });
    });
}

export const questionGroups = ({ sessions }: Study): QuestionGroup[] =>
  sessions.map((session) => ({
    title: `Session ${session.meta.n}: ${session.meta.title}`,
    questions: sessionQuestions(session),
  }));
