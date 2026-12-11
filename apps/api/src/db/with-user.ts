import { sql } from "drizzle-orm";
import { getDb } from "./client";

type Tx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

/**
 * Runs `fn` in a transaction where Postgres Row Level Security knows the current user.
 * Every query on user-owned tables must go through here: RLS policies compare each row's
 * user_id with `app.user_id`, so a missing or wrong id returns no rows instead of leaking.
 * This is the second lock; repositories also filter by userId explicitly.
 */
export async function withUser<T>(userId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  if (!userId) throw new Error("withUser called without a userId");
  return getDb().transaction(async (tx) => {
    // The connection role can bypass RLS; viq_app cannot (see drizzle/0004_app_role.sql).
    await tx.execute(sql`set local role viq_app`);
    await tx.execute(sql`select set_config('app.user_id', ${userId}, true)`);
    return fn(tx);
  });
}

/**
 * For trusted maintenance jobs only (e.g. the orphan-file sweep): RLS still applies,
 * but the `app.system` flag lets the policy match every row.
 */
export async function withSystem<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  return getDb().transaction(async (tx) => {
    await tx.execute(sql`set local role viq_app`);
    await tx.execute(sql`select set_config('app.system', 'on', true)`);
    return fn(tx);
  });
}

export type { Tx };
