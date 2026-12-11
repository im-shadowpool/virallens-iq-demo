import { type LanguageCode, languageName, type WebResearch } from "@viq/shared";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "../db/client";
import { aiUsage } from "../db/schema";
import { configured, env } from "../lib/env";
import { assertWithinBudget, openai, recordUsage } from "../services/ai/openai";

/**
 * Research mode's second half: what the web says, kept apart from the grounded document answer.
 * Only the (standalone) question is sent to web search, never document text. The result is shown
 * under its own "Beyond your documents" heading with links, so it can't pass for a cited fact.
 */

const WEB_SEARCH_KEY = "web_search";
const MAX_CHARS = 2400;
const today = () => new Date().toISOString().slice(0, 10);

async function searchesToday() {
  const [row] = await getDb()
    .select({ n: aiUsage.requests })
    .from(aiUsage)
    .where(and(eq(aiUsage.day, today()), eq(aiUsage.model, WEB_SEARCH_KEY)));
  return row?.n ?? 0;
}

export async function webResearchAvailable() {
  if (!configured.ai || !configured.database || env.WEB_SEARCH_DAILY_LIMIT === 0) return false;
  return (await searchesToday()) < env.WEB_SEARCH_DAILY_LIMIT;
}

const instructions = (language: LanguageCode, foundInDocs: boolean) =>
  `You research a question on the web for someone who also keeps private documents.
Their documents are handled elsewhere; you only report what reliable web sources say.

- ${foundInDocs ? "Their documents already answered the core question. Add useful context the documents may not cover (current rules, definitions, recent changes), without repeating the basics." : "Their documents don't answer this. Answer it from the web."}
- 2 to 5 short sentences, or a short list. Plain language. Write in ${languageName(language)}.
- Prefer official and primary sources (government, regulators, the organisation itself).
- Say when sources disagree or information may be out of date. Never invent facts or links.
- If the question is about something private (a person's details, an account, a password), say you can't research that.
- Don't ask the user questions or offer further help; just report what you found.`;

type Annotation = {
  type: string;
  url?: string;
  title?: string;
  start_index?: number;
  end_index?: number;
};

/** Drops tracking parameters (utm_*) the search tool adds to links. */
export function cleanUrl(url: string) {
  try {
    const u = new URL(url);
    for (const k of [...u.searchParams.keys()]) if (k.startsWith("utm_")) u.searchParams.delete(k);
    return u.toString();
  } catch {
    return url;
  }
}

/** Replaces each cited span with [wN] and returns the cleaned text and the deduplicated sources. */
export function attachWebMarkers(text: string, annotations: Annotation[]): WebResearch {
  const sources: WebResearch["sources"] = [];
  const indexOf = (url: string, title: string) => {
    const at = sources.findIndex((s) => s.url === cleanUrl(url));
    if (at >= 0) return at + 1;
    sources.push({ url: cleanUrl(url), title: title || new URL(url).hostname });
    return sources.length;
  };
  const cites = annotations
    .filter(
      (a): a is Required<Annotation> =>
        a.type === "url_citation" &&
        typeof a.url === "string" &&
        /^https?:\/\//.test(a.url) &&
        typeof a.start_index === "number" &&
        typeof a.end_index === "number",
    )
    .sort((a, b) => a.start_index - b.start_index);
  // Numbers follow reading order; replace from the end so earlier offsets stay valid.
  const numbered = cites.map((c) => ({ ...c, n: indexOf(c.url, c.title ?? "") }));
  let out = text;
  for (const c of [...numbered].reverse()) {
    out = `${out.slice(0, c.start_index)} [w${c.n}]${out.slice(c.end_index)}`;
  }
  out = out
    // Any leftover Markdown links: keep the words, drop the address.
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, "$1")
    .replace(/\(\s*(\[w\d+\])\s*\)/g, "$1")
    .replace(/[ \t]+(\[w\d+\])/g, " $1")
    .replace(/[ \t]+([.,;:!?])/g, "$1")
    .trim();
  if (out.length > MAX_CHARS) out = `${out.slice(0, MAX_CHARS).trimEnd()}…`;
  return { text: out, sources: sources.slice(0, 8) };
}

export async function researchWeb(
  question: string,
  language: LanguageCode,
  foundInDocs: boolean,
): Promise<WebResearch | null> {
  if (!(await webResearchAvailable())) return null;
  await assertWithinBudget();
  const model = env.OPENAI_CHAT_MODEL;
  const res = await openai().responses.create({
    model,
    tools: [{ type: "web_search" }],
    instructions: instructions(language, foundInDocs),
    input: question,
    reasoning: { effort: "low" },
    max_output_tokens: 3000,
    store: false,
  });
  await recordUsage(model, res.usage?.input_tokens, res.usage?.output_tokens);
  await getDb()
    .insert(aiUsage)
    .values({ day: today(), model: WEB_SEARCH_KEY, requests: 1 })
    .onConflictDoUpdate({
      target: [aiUsage.day, aiUsage.model],
      set: { requests: sql`${aiUsage.requests} + 1` },
    });

  let text = "";
  const annotations: Annotation[] = [];
  for (const item of res.output) {
    if (item.type !== "message") continue;
    for (const part of item.content) {
      if (part.type !== "output_text") continue;
      // Annotation offsets are relative to this part's text.
      const offset = text.length;
      text += part.text;
      for (const a of part.annotations as Annotation[]) {
        annotations.push({
          ...a,
          start_index: (a.start_index ?? 0) + offset,
          end_index: (a.end_index ?? 0) + offset,
        });
      }
    }
  }
  if (!text.trim()) return null;
  return attachWebMarkers(text, annotations);
}
