import { ERROR_CODES } from "@viq/shared";
import { sql } from "drizzle-orm";
import OpenAI from "openai";
import { getDb } from "../../db/client";
import { aiUsage } from "../../db/schema";
import { env } from "../../lib/env";
import { HttpError } from "../../lib/errors";

let client: OpenAI | undefined;

export function openai(): OpenAI {
  if (!env.OPENAI_API_KEY) throw HttpError.notConfigured("The AI service");
  client ??= new OpenAI({ apiKey: env.OPENAI_API_KEY, maxRetries: 2, timeout: 60_000 });
  return client;
}

const today = () => new Date().toISOString().slice(0, 10);

/**
 * App-wide daily token budget. The free OpenAI allowance is per day; past it, calls would be
 * billed, so we stop instead and say so.
 */
export async function assertWithinBudget(): Promise<void> {
  const [row] = await getDb()
    .select({
      used: sql<number>`coalesce(sum(${aiUsage.inputTokens} + ${aiUsage.outputTokens}), 0)::int`,
    })
    .from(aiUsage)
    .where(sql`${aiUsage.day} = ${today()}`);
  if ((row?.used ?? 0) >= env.AI_DAILY_TOKEN_BUDGET) {
    throw new HttpError(
      429,
      ERROR_CODES.aiBudget,
      "Today's AI allowance is used up. Please try again tomorrow.",
    );
  }
}

export async function recordUsage(model: string, inputTokens = 0, outputTokens = 0) {
  await getDb()
    .insert(aiUsage)
    .values({ day: today(), model, inputTokens, outputTokens, requests: 1 })
    .onConflictDoUpdate({
      target: [aiUsage.day, aiUsage.model],
      set: {
        inputTokens: sql`${aiUsage.inputTokens} + ${inputTokens}`,
        outputTokens: sql`${aiUsage.outputTokens} + ${outputTokens}`,
        requests: sql`${aiUsage.requests} + 1`,
      },
    });
}
