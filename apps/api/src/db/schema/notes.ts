import type { LanguageCode, NoteContent, NoteKind } from "@viq/shared";
import { index, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { document, documentVersion } from "./documents";

/**
 * Notes generated from one version of a document (short notes, summary, study guide, visual).
 * They repeat the document's content, so they cascade away with the document.
 */
export const note = pgTable(
  "note",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    documentId: uuid()
      .notNull()
      .references(() => document.id, { onDelete: "cascade" }),
    versionId: uuid().references(() => documentVersion.id, { onDelete: "cascade" }),
    kind: text().$type<NoteKind>().notNull(),
    language: text().$type<LanguageCode>().notNull().default("en"),
    title: text().notNull(),
    status: text().$type<"generating" | "ready" | "failed">().notNull().default("generating"),
    error: text(),
    content: jsonb().$type<NoteContent>(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("note_user_created_idx").on(t.userId, t.createdAt),
    index("note_document_idx").on(t.documentId),
  ],
);
