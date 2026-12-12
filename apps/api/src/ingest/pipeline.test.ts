import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { closeDb, getDb } from "../db/client";
import { document, documentVersion, user } from "../db/schema";
import { withUser } from "../db/with-user";
import { configured } from "../lib/env";
import { GAVE_UP, MAX_ATTEMPTS, processVersion } from "./pipeline";

/** A document that keeps killing the server must stop being retried. */
describe.skipIf(!configured.database)("processing attempts", () => {
  const owner = `test_attempts_${randomUUID()}`;
  const documentId = randomUUID();

  const addVersion = async (versionNo: number, attempts: number) => {
    const id = randomUUID();
    await withUser(owner, (tx) =>
      tx.insert(documentVersion).values({
        id,
        documentId,
        userId: owner,
        versionNo,
        filename: "a.txt",
        mimeType: "text/plain",
        sizeBytes: 1,
        sha256: id,
        storageKey: `test/${id}`,
        status: "embedding",
        attempts,
      }),
    );
    return id;
  };
  const read = async (id: string) => {
    const [row] = await withUser(owner, (tx) =>
      tx
        .select()
        .from(documentVersion)
        .where(and(eq(documentVersion.id, id), eq(documentVersion.userId, owner))),
    );
    return row;
  };

  beforeAll(async () => {
    await getDb()
      .insert(user)
      .values({ id: owner, name: "Owner", email: `${owner}@test.local` });
    await withUser(owner, (tx) =>
      tx.insert(document).values({ id: documentId, userId: owner, title: "Heavy" }),
    );
  });

  afterAll(async () => {
    await getDb().delete(user).where(eq(user.id, owner));
    await closeDb();
  });

  it("gives up without reading the file again after too many unfinished runs", async () => {
    const id = await addVersion(1, MAX_ATTEMPTS);
    const load = vi.fn();
    await processVersion(owner, id, load);
    expect(load).not.toHaveBeenCalled();
    expect(await read(id)).toMatchObject({ status: "failed", error: GAVE_UP, attempts: 0 });
  });

  it("counts a run while it works and clears the count when it ends", async () => {
    const id = await addVersion(2, 0);
    let during: number | undefined;
    await processVersion(owner, id, async () => {
      during = (await read(id))?.attempts;
      throw new Error("unreadable");
    });
    expect(during).toBe(1);
    expect(await read(id)).toMatchObject({ status: "failed", attempts: 0 });
  });
});
