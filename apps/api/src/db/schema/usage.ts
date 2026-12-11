import { date, integer, pgTable, primaryKey, text } from "drizzle-orm/pg-core";

/** Daily OpenAI token counter that powers AI_DAILY_TOKEN_BUDGET. App-wide, not per user. */
export const aiUsage = pgTable(
  "ai_usage",
  {
    day: date().notNull(),
    model: text().notNull(),
    inputTokens: integer().notNull().default(0),
    outputTokens: integer().notNull().default(0),
    requests: integer().notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.day, t.model] })],
);
