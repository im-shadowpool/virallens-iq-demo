import { toNodeHandler } from "better-auth/node";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { getAuth } from "./auth/auth";
import { configured, env } from "./lib/env";
import { errorHandler, HttpError, notFoundHandler } from "./lib/errors";
import { logger } from "./lib/logger";
import { sameOriginWrites } from "./middleware/same-origin";
import { accountRouter } from "./routes/account";
import { chatRouter } from "./routes/chat";
import { documentsRouter } from "./routes/documents";
import { healthRouter } from "./routes/health";
import { notesRouter } from "./routes/notes";
import { spacesRouter } from "./routes/spaces";

export function createApp() {
  const app = express();

  // Render (and Cloudflare in front of it) sit before us: trust one proxy hop for real client IPs.
  app.set("trust proxy", 1);
  app.disable("x-powered-by");

  app.use(helmet());
  app.use(
    cors({
      origin: env.WEB_URL,
      credentials: true,
      methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    }),
  );
  app.use(
    pinoHttp({
      logger,
      // Health checks every few seconds would drown the log.
      autoLogging: { ignore: (req) => req.url === "/health" },
      // Method, path and status only: no headers (cookies), no query strings (tokens).
      serializers: {
        req: (req: { id: unknown; method: string; url: string }) => ({
          id: req.id,
          method: req.method,
          path: req.url.split("?")[0],
        }),
        res: (res: { statusCode: number }) => ({ status: res.statusCode }),
      },
    }),
  );

  // Better Auth reads the raw body, so it is mounted BEFORE express.json().
  app.all("/api/auth/{*path}", (req, res, next) => {
    if (!configured.database || !env.BETTER_AUTH_SECRET) {
      next(HttpError.notConfigured("Sign-in"));
      return;
    }
    return toNodeHandler(getAuth())(req, res);
  });

  app.use(express.json({ limit: "1mb" }));

  app.use(healthRouter);
  app.use(
    ["/api/documents", "/api/chat", "/api/spaces", "/api/account", "/api/notes"],
    sameOriginWrites,
  );
  app.use("/api/documents", documentsRouter);
  app.use("/api/chat", chatRouter);
  app.use("/api/spaces", spacesRouter);
  app.use("/api/account", accountRouter);
  app.use("/api/notes", notesRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
