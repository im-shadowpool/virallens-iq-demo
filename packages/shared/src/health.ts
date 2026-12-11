import { z } from "zod";

/** /health response. Lists which services are configured, never their values. */
export const healthSchema = z.object({
  status: z.enum(["ok", "degraded"]),
  version: z.string(),
  uptimeSeconds: z.number(),
  services: z.object({
    database: z.enum(["ok", "error", "not_configured"]),
    storage: z.enum(["configured", "not_configured"]),
    email: z.enum(["configured", "not_configured"]),
    ai: z.enum(["configured", "not_configured"]),
    googleAuth: z.enum(["configured", "not_configured"]),
  }),
});
export type Health = z.infer<typeof healthSchema>;
