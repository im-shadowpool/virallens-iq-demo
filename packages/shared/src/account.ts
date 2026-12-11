import { z } from "zod";
import { languageSchema } from "./languages";

/** Private cloud storage every account gets. Counts every stored file, old versions included. */
export const STORAGE_QUOTA_BYTES = 5 * 1024 * 1024 * 1024;

export const ANSWER_LENGTHS = ["concise", "balanced", "detailed"] as const;
export type AnswerLength = (typeof ANSWER_LENGTHS)[number];

export const PERSONAL_INSTRUCTIONS_MAX = 1500;

/** Per-user preferences that shape answers. Theme lives in the browser (next-themes). */
export const userSettingsSchema = z.object({
  answerLength: z.enum(ANSWER_LENGTHS),
  /** Tables and small infographics in answers when they help. */
  richAnswers: z.boolean(),
  /** Up to three suggested next questions under each answer. */
  followUps: z.boolean(),
  /** Default language for answers and notes. */
  language: languageSchema,
  /** "About me / how to answer", applied to every chat. Never overrides grounding. */
  personalInstructions: z.string().max(PERSONAL_INSTRUCTIONS_MAX),
});
export type UserSettings = z.infer<typeof userSettingsSchema>;

export const DEFAULT_SETTINGS: UserSettings = {
  answerLength: "balanced",
  richAnswers: true,
  followUps: true,
  language: "en",
  personalInstructions: "",
};

export const updateSettingsSchema = userSettingsSchema
  .extend({ personalInstructions: z.string().trim().max(PERSONAL_INSTRUCTIONS_MAX) })
  .partial();

/** What the server can do right now, so the UI only offers what works. */
export const capabilitiesSchema = z.object({
  /** Research mode can search the web (AI configured and the daily web-search allowance left). */
  webResearch: z.boolean(),
  /** Scanned PDFs and photos can be read (needs the AI service). */
  ocr: z.boolean(),
});
export type Capabilities = z.infer<typeof capabilitiesSchema>;

export const settingsResponseSchema = z.object({
  settings: userSettingsSchema,
  capabilities: capabilitiesSchema,
});
export type SettingsResponse = z.infer<typeof settingsResponseSchema>;

export const STORAGE_KINDS = ["pdf", "word", "text", "web", "image", "older"] as const;
export type StorageKind = (typeof STORAGE_KINDS)[number];

export const storageUsageSchema = z.object({
  usedBytes: z.number().int(),
  quotaBytes: z.number().int(),
  documentCount: z.number().int(),
  fileCount: z.number().int(),
  /** Bytes per kind of file. "older" = replaced versions kept for history. */
  byKind: z.array(
    z.object({ kind: z.enum(STORAGE_KINDS), bytes: z.number().int(), files: z.number().int() }),
  ),
  /** The biggest documents (all their versions together). */
  largest: z.array(
    z.object({
      documentId: z.uuid(),
      title: z.string(),
      mimeType: z.string(),
      bytes: z.number().int(),
      versions: z.number().int(),
      sourceUrl: z.string().nullable(),
    }),
  ),
});
export type StorageUsage = z.infer<typeof storageUsageSchema>;
