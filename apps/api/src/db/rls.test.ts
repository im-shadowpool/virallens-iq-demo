import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { configured } from "../lib/env";
import { closeDb, getDb } from "./client";
import { document, user } from "./schema";
import { withUser } from "./with-user";

/**
 * Proves Row Level Security isolates users at the database level, independent of app filters.
 * Runs against the real database (skipped when DATABASE_URL is not set).
 */
describe.skipIf(!configured.database)("row level security", () => {
  const a = `test_a_${randomUUID()}`;
  const b = `test_b_${randomUUID()}`;

  beforeAll(async () => {
    await getDb()
      .insert(user)
      .values([
        { id: a, name: "Test A", email: `${a}@test.local` },
        { id: b, name: "Test B", email: `${b}@test.local` },
      ]);
    await withUser(a, (tx) => tx.insert(document).values({ userId: a, title: "A's private doc" }));
  });

  afterAll(async () => {
    await getDb()
      .delete(user)
      .where(inArray(user.id, [a, b])); // cascades to documents
    await closeDb();
  });

  it("owner sees their document", async () => {
    const rows = await withUser(a, (tx) => tx.select().from(document));
    expect(rows.map((r) => r.userId)).toEqual([a]);
  });

  it("another user sees nothing, even without an app-level filter", async () => {
    const rows = await withUser(b, (tx) => tx.select().from(document));
    expect(rows).toHaveLength(0);
  });

  it("another user cannot write rows owned by someone else", async () => {
    await expect(
      withUser(b, (tx) => tx.insert(document).values({ userId: a, title: "planted" })),
    ).rejects.toThrow();
  });

  it("another user cannot update or delete someone else's rows", async () => {
    await withUser(b, (tx) =>
      tx.update(document).set({ title: "hacked" }).where(eq(document.userId, a)),
    );
    await withUser(b, (tx) => tx.delete(document).where(eq(document.userId, a)));
    const rows = await withUser(a, (tx) => tx.select().from(document));
    expect(rows).toHaveLength(1);
    expect(rows[0]?.title).toBe("A's private doc");
  });
});
