import { eq } from "drizzle-orm";
import { conversation, document, documentVersion, note, space, userSettings } from "../db/schema";
import { withUser } from "../db/with-user";
import { logger } from "../lib/logger";
import { deleteObjects } from "./storage/r2";

/**
 * "Delete my account" means gone, the same promise as deleting a document:
 * 1. every stored file (all versions) is removed from storage; if that fails we stop, and the
 *    account stays so the user can try again (no rows pointing at missing files, no orphans);
 * 2. every row the user owns is deleted, chats first so citations never point at a version
 *    that is being deleted in the same statement (see AI_MISTAKES.md);
 * 3. Better Auth then deletes the user, their sessions and sign-in methods.
 * Runs as Better Auth's beforeDelete hook, so an error here aborts the whole deletion.
 */
export async function purgeUserData(
  userId: string,
  /** Injected in tests; the real one deletes from R2 and throws if any delete fails. */
  removeObjects: (keys: string[]) => Promise<void> = deleteObjects,
) {
  const keys = await withUser(userId, async (tx) => {
    const rows = await tx
      .select({ key: documentVersion.storageKey })
      .from(documentVersion)
      .where(eq(documentVersion.userId, userId));
    return rows.map((r) => r.key);
  });
  await removeObjects(keys);

  const counts = await withUser(userId, async (tx) => {
    const chats = await tx
      .delete(conversation)
      .where(eq(conversation.userId, userId))
      .returning({ id: conversation.id });
    await tx.delete(note).where(eq(note.userId, userId));
    await tx.delete(space).where(eq(space.userId, userId));
    const docs = await tx
      .delete(document)
      .where(eq(document.userId, userId))
      .returning({ id: document.id });
    await tx.delete(userSettings).where(eq(userSettings.userId, userId));
    return { chats: chats.length, documents: docs.length };
  });
  logger.info({ objects: keys.length, ...counts }, "account data purged");
}
