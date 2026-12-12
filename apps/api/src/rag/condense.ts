import { z } from "zod";
import { env } from "../lib/env";
import { structured } from "./llm";

export type Turn = { role: "user" | "assistant"; content: string };

const schema = z.object({ query: z.string() });

const INSTRUCTIONS = `Rewrite the user's latest message as one standalone search question that makes
sense to someone who never saw the conversation.
- Follow-ups often leave the subject out: "what if I fail?", "and for pets?", "how much is it?",
  "what about the second one?". Carry the subject over from the earlier turns: the document,
  exam, course, policy, person or item being discussed. Example: after "what is the pass
  percentage for the exam?", "what if I fail?" becomes "What happens if a student fails the exam?".
- Resolve references like "it", "that clause" or "the second one" the same way.
- If the latest message starts a new topic, or is already standalone, return it unchanged.
Do not answer it. Do not add facts. Keep names, numbers and terms exactly as written.`;

const TRANSLATE = `
The search index is in English. If the message is in another language (Hindi, Telugu, Tamil and so
on), write the standalone question in English. Keep names, numbers and quoted terms as written.`;

/** Letters outside basic Latin (Indic scripts and others): the search query needs English. */
export const needsTranslation = (text: string) => /[\u0900-\u0DFF\u0600-\u06FF]/.test(text);

/**
 * Follow-ups ("and for pets?") become self-contained queries, and questions in Indian languages
 * become English queries (the local embedding model reads English). Plain first questions skip
 * the call.
 */
export async function condenseQuestion(question: string, history: Turn[]): Promise<string> {
  const translate = needsTranslation(question);
  if (!history.length && !translate) return question;
  const transcript = history
    .map((t) => `${t.role === "user" ? "User" : "Assistant"}: ${t.content.slice(0, 600)}`)
    .join("\n");
  try {
    const out = await structured({
      // Spotting an implied subject needs more than the smallest model.
      model: history.length ? env.OPENAI_CHAT_MODEL : env.OPENAI_FAST_MODEL,
      name: "standalone_question",
      schema,
      instructions: translate ? INSTRUCTIONS + TRANSLATE : INSTRUCTIONS,
      input: `${transcript ? `<history>\n${transcript}\n</history>\n\n` : ""}Latest message: ${question}`,
      effort: "none",
      maxOutputTokens: 300,
    });
    const q = out.query.trim();
    return q.length > 0 && q.length < 1000 ? q : question;
  } catch {
    return question;
  }
}
