import { z } from "zod";
import { env } from "../lib/env";
import { structured } from "./llm";

export type Turn = { role: "user" | "assistant"; content: string };

const schema = z.object({ query: z.string() });

const INSTRUCTIONS = `Rewrite the user's latest message as one standalone search question, using the
earlier turns only to resolve references like "it", "that clause" or "the second one".
Do not answer it. Do not add facts. Keep names, numbers and terms exactly as written.
If it is already standalone, return it unchanged.`;

/** Follow-ups ("and for pets?") become self-contained queries; first questions skip the call. */
export async function condenseQuestion(question: string, history: Turn[]): Promise<string> {
  if (!history.length) return question;
  const transcript = history
    .map((t) => `${t.role === "user" ? "User" : "Assistant"}: ${t.content.slice(0, 600)}`)
    .join("\n");
  try {
    const out = await structured({
      model: env.OPENAI_FAST_MODEL,
      name: "standalone_question",
      schema,
      instructions: INSTRUCTIONS,
      input: `<history>\n${transcript}\n</history>\n\nLatest message: ${question}`,
      effort: "none",
      maxOutputTokens: 300,
    });
    const q = out.query.trim();
    return q.length > 0 && q.length < 1000 ? q : question;
  } catch {
    return question;
  }
}
