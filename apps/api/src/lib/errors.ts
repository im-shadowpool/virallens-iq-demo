import { ERROR_CODES, type ErrorCode } from "@viq/shared";
import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { logger } from "./logger";

/** Throw this from any route or service; the error handler turns it into JSON. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "HttpError";
  }

  static notFound(what = "Resource") {
    return new HttpError(404, ERROR_CODES.notFound, `${what} not found`);
  }

  static notConfigured(service: string) {
    return new HttpError(
      503,
      ERROR_CODES.notConfigured,
      `${service} is not configured yet. Add its keys to .env and restart the API.`,
    );
  }
}

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new HttpError(404, ERROR_CODES.notFound, `No route for ${req.method} ${req.path}`));
};

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: { code: ERROR_CODES.badRequest, message: "Invalid request", details: err.issues },
    });
    return;
  }
  if (err instanceof HttpError) {
    res.status(err.status).json({
      error: { code: err.code, message: err.message, details: err.details },
    });
    return;
  }
  // body-parser and similar errors carry a status
  const status = typeof err?.status === "number" ? err.status : 500;
  if (status >= 500) logger.error({ err, path: req.path }, "unhandled error");
  res.status(status).json({
    error: {
      code:
        status === 413
          ? ERROR_CODES.tooLarge
          : status < 500
            ? ERROR_CODES.badRequest
            : ERROR_CODES.internal,
      message: status < 500 ? (err?.message ?? "Bad request") : "Something went wrong on our side.",
    },
  });
};
