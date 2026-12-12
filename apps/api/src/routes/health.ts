import type { Health } from "@viq/shared";
import { sql } from "drizzle-orm";
import { Router } from "express";
import { getDb } from "../db/client";
import { configured } from "../lib/env";

const startedAt = Date.now();

export const healthRouter = Router();

/**
 * Render's health check. It runs every few seconds while the API is awake, so it must not
 * touch the database: that would keep Neon from sleeping and burn its free compute hours.
 */
healthRouter.get("/ping", (_req, res) => {
  res.json({ status: "ok" });
});

/** Setup status, for checking by hand (queries the database). Never shows the keys. */
healthRouter.get("/health", async (_req, res) => {
  let database: Health["services"]["database"] = "not_configured";
  if (configured.database) {
    try {
      await Promise.race([
        getDb().execute(sql`select 1`),
        new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 5_000)),
      ]);
      database = "ok";
    } catch {
      database = "error";
    }
  }
  const as = (ok: boolean): "configured" | "not_configured" =>
    ok ? "configured" : "not_configured";
  const body: Health = {
    status: database === "error" ? "degraded" : "ok",
    version: process.env.npm_package_version ?? "0.1.0",
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    services: {
      database,
      storage: as(configured.storage),
      email: as(configured.email),
      ai: as(configured.ai),
      googleAuth: as(configured.googleAuth),
    },
  };
  res.status(database === "error" ? 503 : 200).json(body);
});
