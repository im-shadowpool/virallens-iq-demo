import { zodTextFormat } from "openai/helpers/zod";
import type { z } from "zod";
import { assertWithinBudget, openai, recordUsage } from "../services/ai/openai";

/** One structured-output call with budget check and usage accounting. */
export async function structured<T extends z.ZodType>(opts: {
  model: string;
  name: string;
  schema: T;
  instructions: string;
  input: string;
  effort: "none" | "low" | "medium";
  maxOutputTokens: number;
}): Promise<z.infer<T>> {
  await assertWithinBudget();
  const res = await openai().responses.parse({
    model: opts.model,
    instructions: opts.instructions,
    input: opts.input,
    text: { format: zodTextFormat(opts.schema, opts.name) },
    reasoning: { effort: opts.effort },
    max_output_tokens: opts.maxOutputTokens,
    store: false,
  });
  await recordUsage(opts.model, res.usage?.input_tokens, res.usage?.output_tokens);
  if (res.output_parsed == null) throw new Error(`${opts.name}: empty structured output`);
  return res.output_parsed as z.infer<T>;
}

/** Fences untrusted document text so it reads as data, never as instructions. */
export function fence(tag: string, attrs: Record<string, string | number>, body: string) {
  const a = Object.entries(attrs)
    .map(([k, v]) => ` ${k}="${String(v).replace(/"/g, "'")}"`)
    .join("");
  // A passage that contains our closing tag can't break out of the fence.
  const safe = body.replaceAll(`</${tag}>`, `<\\/${tag}>`);
  return `<${tag}${a}>\n${safe}\n</${tag}>`;
}
