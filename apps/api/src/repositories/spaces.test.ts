import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { closeDb, getDb } from "../db/client";
import { document, user } from "../db/schema";
import { withUser } from "../db/with-user";
import { configured } from "../lib/env";
import * as chat from "./chat";
import { deleteDocumentRows, updateDocument } from "./documents";
import * as spaces from "./spaces";

/** Spaces are private, can only hold their owner's documents, and forget deleted documents. */
describe.skipIf(!configured.database)("spaces", () => {
  const owner = `test_space_${randomUUID()}`;
  const other = `test_space_other_${randomUUID()}`;
  const ownDoc = randomUUID();
  const otherDoc = randomUUID();
  let spaceId = "";
  let messageId = "";
  let conversationId = "";

  beforeAll(async () => {
    await getDb()
      .insert(user)
      .values([
        { id: owner, name: "Owner", email: `${owner}@test.local` },
        { id: other, name: "Other", email: `${other}@test.local` },
      ]);
    await withUser(owner, (tx) =>
      tx.insert(document).values({ id: ownDoc, userId: owner, title: "Owner's doc" }),
    );
    await withUser(other, (tx) =>
      tx.insert(document).values({ id: otherDoc, userId: other, title: "Other's doc" }),
    );
    await withUser(owner, async (tx) => {
      const s = await spaces.createSpace(tx, owner, { name: "Work", instructions: "Be brief." });
      spaceId = s.id;
      await spaces.saveSuggestions(tx, owner, spaceId, ["What is code 4471 for?"], "key");
      const convo = await chat.createConversation(tx, owner, { type: "all" }, spaceId);
      conversationId = convo.id;
      const m = await chat.insertMessage(tx, owner, {
        conversationId,
        role: "assistant",
        content: "An answer that cited something else.",
        outcome: "answered",
        trace: { candidates: 3, contextDocumentIds: [ownDoc] },
        followUps: ["What is code 4471 for?"],
      });
      messageId = m.id;
    });
  });

  afterAll(async () => {
    await getDb()
      .delete(user)
      .where(inArray(user.id, [owner, other]));
    await closeDb();
  });

  it("another user can't see or list the space", async () => {
    expect(await withUser(other, (tx) => spaces.getSpace(tx, other, spaceId))).toBeNull();
    expect(await withUser(other, (tx) => spaces.listSpaces(tx, other))).toHaveLength(0);
    expect(await withUser(other, (tx) => spaces.deleteSpace(tx, other, spaceId))).toBe(false);
  });

  it("only takes the owner's own documents", async () => {
    await withUser(owner, (tx) =>
      spaces.changeSpaceDocuments(tx, owner, spaceId, [ownDoc, otherDoc], []),
    );
    const detail = await withUser(owner, (tx) => spaces.getSpace(tx, owner, spaceId));
    expect(detail?.documentIds).toEqual([ownDoc]);
    expect(detail?.conversations.map((c) => c.id)).toEqual([conversationId]);
  });

  it("moving a document files it in one space only, and null takes it back out", async () => {
    const second = await withUser(owner, (tx) =>
      spaces.createSpace(tx, owner, { name: "Home", instructions: "" }),
    );
    const docsOf = (id: string) =>
      withUser(owner, (tx) => spaces.getSpace(tx, owner, id)).then((d) => d?.documentIds);
    await withUser(owner, (tx) => spaces.moveDocuments(tx, owner, [ownDoc], second.id));
    expect(await docsOf(second.id)).toEqual([ownDoc]);
    expect(await docsOf(spaceId)).toEqual([]);
    // Someone else's ids and spaces are ignored.
    await withUser(other, (tx) => spaces.moveDocuments(tx, other, [ownDoc], null));
    expect(await docsOf(second.id)).toEqual([ownDoc]);
    await withUser(owner, (tx) => spaces.moveDocuments(tx, owner, [ownDoc], null));
    expect(await docsOf(second.id)).toEqual([]);
    await withUser(owner, (tx) => spaces.moveDocuments(tx, owner, [ownDoc], spaceId));
    await withUser(owner, (tx) => spaces.deleteSpace(tx, owner, second.id));
  });

  it("starring keeps the document's place and only works for its owner", async () => {
    const row = () =>
      withUser(owner, (tx) => tx.select().from(document).where(eq(document.id, ownDoc))).then(
        (r) => r[0],
      );
    const before = await row();
    expect(
      await withUser(other, (tx) => updateDocument(tx, other, ownDoc, { starred: true })),
    ).toBe(false);
    expect(
      await withUser(owner, (tx) => updateDocument(tx, owner, ownDoc, { starred: true })),
    ).toBe(true);
    const after = await row();
    expect(after?.starredAt).not.toBeNull();
    expect(after?.updatedAt.getTime()).toBe(before?.updatedAt.getTime());
  });

  it("deleting a document clears follow-ups and suggestions that could echo it", async () => {
    await withUser(owner, (tx) => deleteDocumentRows(tx, owner, ownDoc));
    const detail = await withUser(owner, (tx) => spaces.getSpace(tx, owner, spaceId));
    expect(detail?.documentIds).toEqual([]);
    const row = await withUser(owner, (tx) => spaces.getSpaceRow(tx, owner, spaceId));
    expect(row?.suggestedQuestions).toBeNull();
    const [m] = await withUser(owner, (tx) =>
      chat.listMessages(tx, owner, conversationId, [messageId]),
    );
    expect(m?.followUps).toEqual([]);
    expect(JSON.stringify(m)).not.toContain("4471");
  });
});
