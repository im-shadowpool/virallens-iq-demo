import { z } from "zod";
import { languageSchema } from "./languages";
import { visualSchema } from "./visuals";

export const conversationScopeSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("all") }),
  z.object({ type: z.literal("documents"), documentIds: z.array(z.uuid()).min(1).max(50) }),
]);
export type ConversationScope = z.infer<typeof conversationScopeSchema>;

export const createConversationSchema = z.object({
  scope: conversationScopeSchema,
  /** Start the chat inside a space: it then searches the space's documents. */
  spaceId: z.uuid().optional(),
});

export const QUESTION_MAX = 2000;

/**
 * documents: answers only from your documents, every claim cited and checked (the default).
 * research: the same grounded answer first, then a clearly separate "beyond your documents"
 * section researched on the web, with links. The two are never mixed.
 */
export const ANSWER_MODES = ["documents", "research"] as const;
export type AnswerMode = (typeof ANSWER_MODES)[number];

export const askSchema = z.object({
  question: z.string().trim().min(1).max(QUESTION_MAX),
  mode: z.enum(ANSWER_MODES).default("documents"),
  /** Answer language; defaults to the user's setting. */
  language: languageSchema.optional(),
});
export type AskInput = z.input<typeof askSchema>;

/** "Search the web instead" on an answer that wasn't in the documents. */
export const searchWebSchema = z.object({ language: languageSchema.optional() });

/** Research mode: what the web said, kept apart from document answers. */
export const webResearchSchema = z.object({
  /** Markdown-light text; [w1], [w2] point at sources. */
  text: z.string(),
  sources: z.array(z.object({ title: z.string(), url: z.string() })),
});
export type WebResearch = z.infer<typeof webResearchSchema>;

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

export const messageStepsSchema = z.object({
  /** The question was rewritten to stand alone (it followed up on earlier turns). */
  rewritten: z.boolean(),
  /** Passages found by search, and how many were relevant enough to use. */
  searched: z.number().int(),
  relevant: z.number().int(),
  /** Quotes in the answer, and how many were found word for word. */
  quotes: z.number().int(),
  verified: z.number().int(),
  ms: z.number().int(),
});
export type MessageSteps = z.infer<typeof messageStepsSchema>;

export const messageViewSchema = z.object({
  id: z.uuid(),
  role: z.enum(["user", "assistant"]),
  content: z.string(),
  outcome: z.enum(["answered", "abstained", "error"]).nullable(),
  createdAt: z.iso.datetime(),
  citations: z.array(citationViewSchema),
  /** For abstentions: the nearest passages we found, so the user can look for themselves. */
  closest: z.array(sourceRefSchema),
  /** Up to three questions to ask next (answered messages only). */
  followUps: z.array(z.string()),
  /** What the pipeline did, for the expandable steps line. Counts and timings only. */
  steps: messageStepsSchema.nullable(),
  /** A small infographic built from cited figures (answered messages only). */
  visual: visualSchema.nullable(),
  /** Research mode only: the clearly labelled web part. */
  research: webResearchSchema.nullable(),
  mode: z.enum(ANSWER_MODES),
});
export type MessageView = z.infer<typeof messageViewSchema>;

export const conversationSummarySchema = z.object({
  id: z.uuid(),
  title: z.string(),
  scope: conversationScopeSchema,
  spaceId: z.uuid().nullable(),
  pinned: z.boolean(),
  archived: z.boolean(),
  updatedAt: z.iso.datetime(),
});
export type ConversationSummary = z.infer<typeof conversationSummarySchema>;

export const CONVERSATION_TITLE_MAX = 120;

/** Sidebar ⋯ menu: rename, pin, archive. Archiving also unpins. */
export const updateConversationSchema = z
  .object({
    title: z.string().trim().min(1).max(CONVERSATION_TITLE_MAX),
    pinned: z.boolean(),
    archived: z.boolean(),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Nothing to change");
export type UpdateConversationInput = z.infer<typeof updateConversationSchema>;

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
  "researching",
] as const;
export type ChatStage = (typeof CHAT_STAGES)[number];

/** Server-sent events while an answer is produced. */
export type ChatEvent =
  | { type: "status"; stage: ChatStage; detail?: string }
  /**
   * The answer as the model writes it, a piece at a time. It is a draft: its quotes are checked
   * afterwards, and the "done" message (checked) replaces it. If the check fails, the draft is
   * withdrawn with "draft_discarded" and the turn ends as an abstention.
   */
  | { type: "draft"; delta: string }
  | { type: "draft_discarded" }
  | { type: "done"; message: MessageView; userMessageId: string }
  | { type: "error"; message: string; code: string };
