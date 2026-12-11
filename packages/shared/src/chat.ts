import { z } from "zod";

export const conversationScopeSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("all") }),
  z.object({ type: z.literal("documents"), documentIds: z.array(z.uuid()).min(1).max(50) }),
]);
export type ConversationScope = z.infer<typeof conversationScopeSchema>;

export const createConversationSchema = z.object({ scope: conversationScopeSchema });

export const QUESTION_MAX = 2000;
export const askSchema = z.object({ question: z.string().trim().min(1).max(QUESTION_MAX) });

export const citationViewSchema = z.object({
  marker: z.number().int(),
  documentId: z.uuid().nullable(),
  versionId: z.uuid().nullable(),
  chunkId: z.uuid().nullable(),
  documentTitle: z.string().nullable(),
  versionNo: z.number().int().nullable(),
  quote: z.string().nullable(),
  verified: z.boolean(),
  page: z.number().int().nullable(),
  pageEnd: z.number().int().nullable(),
  /** The source document was deleted: only the marker remains. */
  deleted: z.boolean(),
  /** A newer version of the document has replaced the cited one. */
  superseded: z.boolean(),
});
export type CitationView = z.infer<typeof citationViewSchema>;

export const sourceRefSchema = z.object({
  chunkId: z.uuid(),
  documentId: z.uuid(),
  documentTitle: z.string(),
  heading: z.string().nullable(),
  page: z.number().int().nullable(),
});
export type SourceRef = z.infer<typeof sourceRefSchema>;

export const messageViewSchema = z.object({
  id: z.uuid(),
  role: z.enum(["user", "assistant"]),
  content: z.string(),
  outcome: z.enum(["answered", "abstained", "error"]).nullable(),
  createdAt: z.iso.datetime(),
  citations: z.array(citationViewSchema),
  /** For abstentions: the nearest passages we found, so the user can look for themselves. */
  closest: z.array(sourceRefSchema),
});
export type MessageView = z.infer<typeof messageViewSchema>;

export const conversationSummarySchema = z.object({
  id: z.uuid(),
  title: z.string(),
  scope: conversationScopeSchema,
  updatedAt: z.iso.datetime(),
});
export type ConversationSummary = z.infer<typeof conversationSummarySchema>;

export const conversationDetailSchema = conversationSummarySchema.extend({
  messages: z.array(messageViewSchema),
});
export type ConversationDetail = z.infer<typeof conversationDetailSchema>;

/** A passage opened from a citation, with enough context to check it. */
export const sourcePassageSchema = z.object({
  chunkId: z.uuid(),
  documentId: z.uuid(),
  versionId: z.uuid(),
  documentTitle: z.string(),
  versionNo: z.number().int(),
  isCurrent: z.boolean(),
  heading: z.string().nullable(),
  content: z.string(),
  kind: z.enum(["text", "table"]),
  page: z.number().int().nullable(),
  pageEnd: z.number().int().nullable(),
});
export type SourcePassage = z.infer<typeof sourcePassageSchema>;

export const CHAT_STAGES = [
  "understanding",
  "searching",
  "ranking",
  "writing",
  "checking",
] as const;
export type ChatStage = (typeof CHAT_STAGES)[number];

/** Server-sent events while an answer is produced. */
export type ChatEvent =
  | { type: "status"; stage: ChatStage; detail?: string }
  | { type: "done"; message: MessageView; userMessageId: string }
  | { type: "error"; message: string; code: string };
