import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";
import { env } from "../lib/env";
import { HttpError } from "../lib/errors";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

let pool: pg.Pool | undefined;
let db: Database | undefined;

/** The shared database handle. Throws a clear 503 if DATABASE_URL isn't set yet. */
export function getDb(): Database {
  if (db) return db;
  if (!env.DATABASE_URL) throw HttpError.notConfigured("The database");
  pool = new pg.Pool({
    connectionString: env.DATABASE_URL,
    max: 10,
    // Neon closes idle connections; keep ours short-lived too.
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });
  db = drizzle({ client: pool, schema, casing: "snake_case" });
  return db;
}

export async function closeDb(): Promise<void> {
  await pool?.end();
  pool = undefined;
  db = undefined;
}
