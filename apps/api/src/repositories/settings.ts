import { DEFAULT_SETTINGS, type UserSettings } from "@viq/shared";
import { eq } from "drizzle-orm";
import { userSettings } from "../db/schema";
import type { Tx } from "../db/with-user";

export async function getSettings(tx: Tx, userId: string): Promise<UserSettings> {
  const [row] = await tx.select().from(userSettings).where(eq(userSettings.userId, userId));
  if (!row) return { ...DEFAULT_SETTINGS };
  return {
    answerLength: row.answerLength,
    richAnswers: row.richAnswers,
    followUps: row.followUps,
    language: row.language,
    personalInstructions: row.personalInstructions,
  };
}

export async function saveSettings(
  tx: Tx,
  userId: string,
  patch: Partial<UserSettings>,
): Promise<UserSettings> {
  const next = { ...(await getSettings(tx, userId)), ...patch };
  await tx
    .insert(userSettings)
    .values({ userId, ...next })
    .onConflictDoUpdate({ target: userSettings.userId, set: { ...next, updatedAt: new Date() } });
  return next;
}
