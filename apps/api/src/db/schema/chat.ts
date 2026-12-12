import type { AnswerMode, Visual, WebResearch } from "@viq/shared";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { chunk, document, documentVersion } from "./documents";
import { space } from "./spaces";

export type ConversationScope = { type: "all" } | { type: "documents"; documentIds: string[] };

export const messageRole = pgEnum("message_role", ["user", "assistant"]);
export const messageOutcome = pgEnum("message_outcome", ["answered", "abstained", "error"]);

export const conversation = pgTable(
  "conversation",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text().notNull().default("New chat"),
    scope: jsonb().$type<ConversationScope>().notNull().default({ type: "all" }),
    /** Set when the chat belongs to a space: it searches the space's documents. */
    spaceId: uuid().references(() => space.id, { onDelete: "cascade" }),
    /** Pinned chats sit at the top of the sidebar. */
    pinnedAt: timestamp({ withTimezone: true }),
    /** Archived chats leave the sidebar; Settings › Data lists them. */
    archivedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("conversation_user_updated_idx").on(t.userId, t.updatedAt),
    index("conversation_space_idx").on(t.spaceId),
  ],
);

export const message = pgTable(
  "message",
  {
    id: uuid().primaryKey().defaultRandom(),
    conversationId: uuid()
      .notNull()
      .references(() => conversation.id, { onDelete: "cascade" }),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: messageRole().notNull(),
    content: text().notNull(),
    outcome: messageOutcome(),
    /** What retrieval did: counts, scores, timings. No document text. */
    trace: jsonb().$type<Record<string, unknown>>(),
    /** Up to three next questions suggested with an answer. Wiped with the answer on delete. */
    followUps: jsonb().$type<string[]>(),
    /** Infographic built from cited figures. Wiped with the answer on delete. */
    visual: jsonb().$type<Visual>(),
    /** Research mode: the separate web part (question-derived, no document text). */
    research: jsonb().$type<WebResearch>(),
    mode: text().$type<AnswerMode>().notNull().default("documents"),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("message_conversation_idx").on(t.conversationId, t.createdAt),
    index("message_user_id_idx").on(t.userId),
  ],
);

/** One [n] marker in an assistant answer. Survives deletion of its source as a tombstone. */
export const citation = pgTable(
  "citation",
  {
    id: uuid().primaryKey().defaultRandom(),
    messageId: uuid()
      .notNull()
      .references(() => message.id, { onDelete: "cascade" }),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    documentId: uuid().references(() => document.id, { onDelete: "set null" }),
    versionId: uuid().references(() => documentVersion.id, { onDelete: "set null" }),
    chunkId: uuid().references(() => chunk.id, { onDelete: "set null" }),
    marker: integer().notNull(),
    /** Wiped when the source document is deleted. */
    quote: text(),
    /** True when the quote was found word for word in the cited passage after generation. */
    verified: boolean().notNull().default(false),
    page: integer(),
    pageEnd: integer(),
  },
  (t) => [
    index("citation_message_idx").on(t.messageId),
    index("citation_user_id_idx").on(t.userId),
    index("citation_document_idx").on(t.documentId),
  ],
);
