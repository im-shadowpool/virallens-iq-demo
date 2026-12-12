import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { closeDb, getDb } from "../db/client";
import { chunk, document, documentVersion, user } from "../db/schema";
import { withUser } from "../db/with-user";
import { configured } from "../lib/env";
import * as chat from "./chat";
import { DELETED_ANSWER_TEXT, deleteDocumentRows } from "./documents";

/**
 * Delete means gone, including in chats: answers that cited a deleted document lose their
 * text and quotes, other answers stay. Also covers the cascade bug where deleting a cited
 * document failed a foreign-key check. Runs against the real database.
 */
describe.skipIf(!configured.database)("chat history after a document is deleted", () => {
  const userId = `test_chat_${randomUUID()}`;
  const other = `test_chat_other_${randomUUID()}`;
  const keepDoc = randomUUID();
  const dropDoc = randomUUID();
  let conversationId = "";
  const ids: Record<string, string> = {};

  async function seedDoc(
    tx: Parameters<Parameters<typeof withUser>[1]>[0],
    docId: string,
    text: string,
  ) {
    const versionId = randomUUID();
    await tx.insert(document).values({ id: docId, userId, title: `doc ${docId.slice(0, 4)}` });
    await tx.insert(documentVersion).values({
      id: versionId,
      documentId: docId,
      userId,
      versionNo: 1,
      filename: "x.txt",
      mimeType: "text/plain",
      sizeBytes: text.length,
      sha256: randomUUID(),
      storageKey: `test/${versionId}`,
      status: "ready",
    });
    await tx.update(document).set({ currentVersionId: versionId }).where(eq(document.id, docId));
    const [c] = await tx
      .insert(chunk)
      .values({
        userId,
        documentId: docId,
        versionId,
        ordinal: 0,
        content: text,
        tokenCount: 10,
        pageStart: 1,
      })
      .returning({ id: chunk.id });
    return { versionId, chunkId: c?.id as string };
  }

  beforeAll(async () => {
    await getDb()
      .insert(user)
      .values([
        { id: userId, name: "Chat test", email: `${userId}@test.local` },
        { id: other, name: "Other", email: `${other}@test.local` },
      ]);
    await withUser(userId, async (tx) => {
      const keep = await seedDoc(tx, keepDoc, "The deposit is $3,600.");
      const drop = await seedDoc(tx, dropDoc, "The secret code is 4471.");
      const convo = await chat.createConversation(tx, userId, { type: "all" });
      conversationId = convo.id;
      for (const [name, src, text] of [
        ["keep", keep, "Deposit is $3,600 [1]."],
        ["drop", drop, "The code is 4471 [1]."],
      ] as const) {
        const m = await chat.insertMessage(tx, userId, {
          conversationId,
          role: "assistant",
          content: text,
          outcome: "answered",
          trace: null,
        });
        ids[name] = m.id;
        await chat.insertCitations(tx, userId, m.id, [
          {
            marker: 1,
            documentId: name === "keep" ? keepDoc : dropDoc,
            versionId: src.versionId,
            chunkId: src.chunkId,
            quote: name === "keep" ? "The deposit is $3,600" : "The secret code is 4471",
            verified: true,
            page: 1,
          },
        ]);
      }
    });
  });

  afterAll(async () => {
    await getDb()
      .delete(user)
      .where(inArray(user.id, [userId, other]));
    await closeDb();
  });

  it("another user can't read the conversation", async () => {
    const seen = await withUser(other, (tx) => chat.getConversation(tx, other, conversationId));
    expect(seen).toBeNull();
    const msgs = await withUser(other, (tx) => chat.listMessages(tx, other, conversationId));
    expect(msgs).toHaveLength(0);
  });

  it("deleting a cited document succeeds and erases what came from it", async () => {
    const ok = await withUser(userId, (tx) => deleteDocumentRows(tx, userId, dropDoc));
    expect(ok).toBe(true);

    const msgs = await withUser(userId, (tx) => chat.listMessages(tx, userId, conversationId));
    const dropped = msgs.find((m) => m.id === ids.drop);
    const kept = msgs.find((m) => m.id === ids.keep);

    expect(dropped?.content).toBe(DELETED_ANSWER_TEXT);
    expect(dropped?.citations[0]).toMatchObject({
      deleted: true,
      quote: null,
      documentId: null,
      chunkId: null,
    });
    expect(JSON.stringify(dropped)).not.toContain("4471");

    expect(kept?.content).toBe("Deposit is $3,600 [1].");
    expect(kept?.citations[0]).toMatchObject({
      deleted: false,
      verified: true,
      quote: "The deposit is $3,600",
    });
  });
});

/** Sidebar ⋯ menu: pin, rename and archive stay inside the owner's account. */
describe.skipIf(!configured.database)("pinning and archiving chats", () => {
  const userId = `test_pin_${randomUUID()}`;
  const other = `test_pin_other_${randomUUID()}`;
  let older = "";
  let newer = "";

  beforeAll(async () => {
    await getDb()
      .insert(user)
      .values([
        { id: userId, name: "Pin test", email: `${userId}@test.local` },
        { id: other, name: "Other", email: `${other}@test.local` },
      ]);
    await withUser(userId, async (tx) => {
      older = (await chat.createConversation(tx, userId, { type: "all" })).id;
      newer = (await chat.createConversation(tx, userId, { type: "all" })).id;
    });
  });

  afterAll(async () => {
    await getDb()
      .delete(user)
      .where(inArray(user.id, [userId, other]));
    await closeDb();
  });

  it("puts a pinned chat first without making it look recent", async () => {
    const before = await withUser(userId, (tx) => chat.getConversation(tx, userId, older));
    const pinned = await withUser(userId, (tx) =>
      chat.updateConversation(tx, userId, older, { pinned: true }),
    );
    expect(pinned?.pinned).toBe(true);
    expect(pinned?.updatedAt).toBe(before?.updatedAt);
    const list = await withUser(userId, (tx) => chat.listConversations(tx, userId));
    expect(list.map((c) => c.id)).toEqual([older, newer]);
  });

  it("archiving hides the chat from the sidebar, unpins it and lists it in the archive", async () => {
    const archived = await withUser(userId, (tx) =>
      chat.updateConversation(tx, userId, older, { archived: true }),
    );
    expect(archived).toMatchObject({ archived: true, pinned: false });
    const list = await withUser(userId, (tx) => chat.listConversations(tx, userId));
    expect(list.map((c) => c.id)).toEqual([newer]);
    const archive = await withUser(userId, (tx) =>
      chat.listConversations(tx, userId, { archived: true }),
    );
    expect(archive.map((c) => c.id)).toEqual([older]);
  });

  it("another user can't rename, pin or archive it", async () => {
    const res = await withUser(other, (tx) =>
      chat.updateConversation(tx, other, newer, { title: "Mine now", pinned: true }),
    );
    expect(res).toBeNull();
    const mine = await withUser(userId, (tx) => chat.getConversation(tx, userId, newer));
    expect(mine).toMatchObject({ title: "New chat", pinned: false });
  });
});
