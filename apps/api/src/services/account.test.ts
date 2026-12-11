import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { closeDb, getDb } from "../db/client";
import {
  conversation,
  document,
  documentVersion,
  note,
  space,
  user,
  userSettings,
} from "../db/schema";
import { withUser } from "../db/with-user";
import { configured } from "../lib/env";
import { createConversation } from "../repositories/chat";
import { getSettings, saveSettings } from "../repositories/settings";
import { assertQuota, QuotaExceededError, storageUsage } from "../repositories/storage";
import { purgeUserData } from "./account";

/** Delete my account leaves nothing behind for that user, and nothing changes for anyone else. */
describe.skipIf(!configured.database)("account", () => {
  const a = `test_acct_${randomUUID()}`;
  const b = `test_acct_other_${randomUUID()}`;

  const seed = async (userId: string) => {
    const documentId = randomUUID();
    const versionId = randomUUID();
    await withUser(userId, async (tx) => {
      await tx.insert(document).values({ id: documentId, userId, title: "Doc" });
      await tx.insert(documentVersion).values({
        id: versionId,
        documentId,
        userId,
        versionNo: 1,
        filename: "doc.pdf",
        mimeType: "application/pdf",
        sizeBytes: 2_000_000_000,
        sha256: randomUUID(),
        storageKey: `test/${userId}/${versionId}`,
        status: "ready",
      });
      await tx
        .insert(note)
        .values({ userId, documentId, versionId, kind: "notes", title: "Notes", status: "ready" });
      await tx.insert(space).values({ userId, name: "Space" });
      await createConversation(tx, userId, { type: "all" });
      await saveSettings(tx, userId, { answerLength: "detailed", language: "te" });
    });
  };

  beforeAll(async () => {
    await getDb()
      .insert(user)
      .values([
        { id: a, name: "A", email: `${a}@test.local` },
        { id: b, name: "B", email: `${b}@test.local` },
      ]);
    await seed(a);
    await seed(b);
  });

  afterAll(async () => {
    await getDb()
      .delete(user)
      .where(inArray(user.id, [a, b]));
    await closeDb();
  });

  it("keeps settings private to their owner", async () => {
    expect((await withUser(a, (tx) => getSettings(tx, a))).language).toBe("te");
    // B's transaction can't see A's row, so A's id reads as defaults.
    expect((await withUser(b, (tx) => getSettings(tx, a))).language).toBe("en");
  });

  it("counts every stored file against the 5 GB quota", async () => {
    const usage = await withUser(a, (tx) => storageUsage(tx, a));
    expect(usage.usedBytes).toBe(2_000_000_000);
    expect(usage.byKind).toEqual([{ kind: "pdf", bytes: 2_000_000_000, files: 1 }]);
    await expect(withUser(a, (tx) => assertQuota(tx, a, 3_000_000_000))).resolves.toBeUndefined();
    await expect(withUser(a, (tx) => assertQuota(tx, a, 4_000_000_000))).rejects.toBeInstanceOf(
      QuotaExceededError,
    );
  });

  it("stops before touching any row when storage refuses to delete", async () => {
    await expect(
      purgeUserData(a, async () => {
        throw new Error("storage down");
      }),
    ).rejects.toThrow("storage down");
    expect((await withUser(a, (tx) => storageUsage(tx, a))).documentCount).toBe(1);
  });

  it("purges every row the user owns and leaves other users untouched", async () => {
    const removed: string[] = [];
    await purgeUserData(a, async (keys) => {
      removed.push(...keys);
    });
    expect(removed).toHaveLength(1);
    expect(removed[0]).toContain(a);
    const counts = async (id: string) =>
      Promise.all(
        [document, documentVersion, note, space, conversation, userSettings].map((t) =>
          getDb()
            .select()
            .from(t)
            .where(eq(t.userId, id))
            .then((r) => r.length),
        ),
      );
    expect(await counts(a)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(await counts(b)).toEqual([1, 1, 1, 1, 1, 1]);
  });
});
