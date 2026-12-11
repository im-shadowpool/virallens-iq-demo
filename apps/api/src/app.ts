import cors from "cors";
import express from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { env } from "./lib/env";
import { errorHandler, notFoundHandler } from "./lib/errors";
import { logger } from "./lib/logger";
import { healthRouter } from "./routes/health";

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
    }),
  );

  // Better Auth's handler is mounted here in Phase 2, BEFORE express.json() (it reads the raw body).

  app.use(express.json({ limit: "1mb" }));

  app.use(healthRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
