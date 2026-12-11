import pino from "pino";
import { env, isProduction } from "./env";

/**
 * Structured logger. Document text, questions, answers and credentials are redacted:
 * logs carry ids, sizes and timings only (see docs/engineering/ENGINEERING_NOTES.md §6).
 */
type ErrorLike = {
  name?: string;
  message?: string;
  code?: string;
  stack?: string;
  cause?: unknown;
};

/**
 * Errors can carry document text: a failed SQL insert repeats its parameters (chunk content) in
 * `message` and `params`. Keep the name, the database's own message and code, and a short stack.
 */
export function safeError(err: unknown) {
  if (!err || typeof err !== "object") return { message: String(err).slice(0, 300) };
  const e = err as ErrorLike & { query?: unknown; params?: unknown };
  const isQueryError = "query" in e || "params" in e;
  const cause = e.cause && typeof e.cause === "object" ? (e.cause as ErrorLike) : undefined;
  return {
    type: e.name,
    message: (isQueryError ? (cause?.message ?? "database query failed") : (e.message ?? "")).slice(
      0,
      300,
    ),
    code: cause?.code ?? e.code,
    stack: e.stack
      ?.split("\n")
      .slice(isQueryError ? 2 : 0, 8)
      .join("\n"),
  };
}

export const logger = pino({
  serializers: { err: safeError },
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
