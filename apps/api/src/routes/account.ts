import { type SettingsResponse, updateSettingsSchema } from "@viq/shared";
import { Router } from "express";
import { withUser } from "../db/with-user";
import { configured } from "../lib/env";
import { currentUser, requireUser } from "../middleware/require-user";
import { webResearchAvailable } from "../rag/research";
import { getSettings, saveSettings } from "../repositories/settings";
import { storageUsage } from "../repositories/storage";

export const accountRouter = Router();
accountRouter.use(requireUser);

async function capabilities() {
  return { webResearch: await webResearchAvailable(), ocr: configured.ai };
}

accountRouter.get("/settings", async (req, res) => {
  const { id: userId } = currentUser(req);
  const settings = await withUser(userId, (tx) => getSettings(tx, userId));
  res.json({ settings, capabilities: await capabilities() } satisfies SettingsResponse);
});

accountRouter.patch("/settings", async (req, res) => {
  const { id: userId } = currentUser(req);
  const patch = updateSettingsSchema.parse(req.body);
  const settings = await withUser(userId, (tx) => saveSettings(tx, userId, patch));
  res.json({ settings, capabilities: await capabilities() } satisfies SettingsResponse);
});

accountRouter.get("/storage", async (req, res) => {
  const { id: userId } = currentUser(req);
  res.json(await withUser(userId, (tx) => storageUsage(tx, userId)));
});
