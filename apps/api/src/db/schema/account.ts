import type { AnswerLength, LanguageCode } from "@viq/shared";
import { boolean, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "./auth";

/** One row per user, created on first save. Missing row = defaults (DEFAULT_SETTINGS). */
export const userSettings = pgTable("user_settings", {
  userId: text()
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  answerLength: text().$type<AnswerLength>().notNull().default("balanced"),
  richAnswers: boolean().notNull().default(true),
  followUps: boolean().notNull().default(true),
  language: text().$type<LanguageCode>().notNull().default("en"),
  personalInstructions: text().notNull().default(""),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});
