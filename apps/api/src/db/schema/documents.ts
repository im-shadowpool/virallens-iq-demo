import type { DocumentBrief } from "@viq/shared";
import { VERSION_STATUSES } from "@viq/shared";
import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  customType,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  vector,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

/**
 * bge-small-en-v1.5 (local, default) returns 384 numbers per text. OpenAI text-embedding-3-*
 * can be asked for 384 too (`dimensions`), so switching provider needs a re-embed, not a migration.
 */
export const EMBEDDING_DIMENSIONS = 384;

const tsvector = customType<{ data: string }>({
  dataType: () => "tsvector",
});

export const versionStatus = pgEnum("version_status", VERSION_STATUSES);
export const chunkKind = pgEnum("chunk_kind", ["text", "table"]);

/** The long-lived thing a user thinks of ("Lease agreement"). */
export const document = pgTable(
  "document",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text().notNull(),
    /** For documents saved from a web link: the address it was fetched from. */
    sourceUrl: text(),
    /** Only this version is searchable. Moves when a newer version finishes processing. */
    currentVersionId: uuid().references((): AnyPgColumn => documentVersion.id, {
      onDelete: "set null",
    }),
    /** Set when the owner marks it as a favourite. */
    starredAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index("document_user_id_idx").on(t.userId)],
);

/** One uploaded file. A document has v1, v2, ... */
export const documentVersion = pgTable(
  "document_version",
  {
    id: uuid().primaryKey().defaultRandom(),
    documentId: uuid()
      .notNull()
      .references(() => document.id, { onDelete: "cascade" }),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    versionNo: integer().notNull(),
    filename: text().notNull(),
    mimeType: text().notNull(),
    sizeBytes: integer().notNull(),
    sha256: text().notNull(),
    storageKey: text().notNull(),
    status: versionStatus().notNull().default("queued"),
    /** 0–100 within the current stage, for the progress animation. */
    progress: integer().notNull().default(0),
    /** Processing runs started and never finished, i.e. the server died during them. */
    attempts: integer().notNull().default(0),
    error: text(),
    pageCount: integer(),
    /** Pages read with OCR (scans and photos have no text layer). */
    ocrPages: integer(),
    /** A note for the user about how the file was read (e.g. the OCR page limit). */
    notice: text(),
    brief: jsonb().$type<DocumentBrief>(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    readyAt: timestamp({ withTimezone: true }),
    supersededAt: timestamp({ withTimezone: true }),
  },
  (t) => [
    index("document_version_user_id_idx").on(t.userId),
    uniqueIndex("document_version_document_no_uq").on(t.documentId, t.versionNo),
    index("document_version_user_sha_idx").on(t.userId, t.sha256),
  ],
);

/** A retrievable piece of a document version. */
export const chunk = pgTable(
  "chunk",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    documentId: uuid()
      .notNull()
      .references(() => document.id, { onDelete: "cascade" }),
    versionId: uuid()
      .notNull()
      .references(() => documentVersion.id, { onDelete: "cascade" }),
    ordinal: integer().notNull(),
    kind: chunkKind().notNull().default("text"),
    /** Heading trail, e.g. "Lease › 4. Rent › 4.2 Late fees". */
    heading: text(),
    content: text().notNull(),
    pageStart: integer(),
    pageEnd: integer(),
    tokenCount: integer().notNull(),
    embedding: vector({ dimensions: EMBEDDING_DIMENSIONS }),
    /** Keyword-search column; headings weigh more than body text. */
    tsv: tsvector().generatedAlwaysAs(
      sql`setweight(to_tsvector('english', coalesce(heading, '')), 'A') || setweight(to_tsvector('english', content), 'B')`,
    ),
  },
  (t) => [
    index("chunk_user_id_idx").on(t.userId),
    index("chunk_version_id_idx").on(t.versionId, t.ordinal),
    index("chunk_embedding_hnsw_idx").using("hnsw", t.embedding.op("vector_cosine_ops")),
    index("chunk_tsv_gin_idx").using("gin", t.tsv),
  ],
);
