import { index, jsonb, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { document } from "./documents";

/**
 * A space groups documents (files and saved web pages) with standing instructions.
 * Chats started in a space search only its documents and follow its instructions.
 */
export const space = pgTable(
  "space",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text().notNull(),
    /** The owner's standing instructions (focus, tone, format). Never overrides grounding. */
    instructions: text().notNull().default(""),
    /** Starter questions generated from the space's documents and instructions. */
    suggestedQuestions: jsonb().$type<string[]>(),
    /** What the suggestions were generated from (document versions + instructions), to spot staleness. */
    suggestionsKey: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index("space_user_updated_idx").on(t.userId, t.updatedAt)],
);

export const spaceDocument = pgTable(
  "space_document",
  {
    spaceId: uuid()
      .notNull()
      .references(() => space.id, { onDelete: "cascade" }),
    documentId: uuid()
      .notNull()
      .references(() => document.id, { onDelete: "cascade" }),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    addedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.spaceId, t.documentId] }),
    index("space_document_document_idx").on(t.documentId),
    index("space_document_user_idx").on(t.userId),
  ],
);
