import pino from "pino";
import { env, isProduction } from "./env";

/**
 * Structured logger. Document text, questions, answers and credentials are redacted:
 * logs carry ids, sizes and timings only (see docs/engineering/ENGINEERING_NOTES.md §6).
 */
export const logger = pino({
  level: env.NODE_ENV === "test" ? "silent" : isProduction ? "info" : "debug",
  redact: {
    paths: [
      "req.headers.cookie",
      "req.headers.authorization",
      'res.headers["set-cookie"]',
      "*.password",
      "*.content",
      "*.text",
      "*.question",
      "*.answer",
      "*.quote",
    ],
    censor: "[redacted]",
  },
  ...(isProduction
    ? {}
    : {
        transport: { target: "pino-pretty", options: { colorize: true, ignore: "pid,hostname" } },
      }),
});
