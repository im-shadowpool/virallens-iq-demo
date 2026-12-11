import { ERROR_CODES } from "@viq/shared";
import type { RequestHandler } from "express";
import { env } from "../lib/env";
import { HttpError } from "../lib/errors";

const SAFE = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * CSRF defence in depth (SameSite=Lax cookies are the first layer): a browser always sends
 * Origin on cross-origin writes, so a write from any other site is refused. A multipart upload
 * is a "simple" request that skips the CORS preflight, which is why CORS alone isn't enough.
 * Requests with no Origin (curl, server-to-server) can't carry a victim's browser cookies.
 */
export const sameOriginWrites: RequestHandler = (req, _res, next) => {
  const origin = req.get("origin");
  if (SAFE.has(req.method) || !origin || origin === new URL(env.WEB_URL).origin) {
    next();
    return;
  }
  next(
    new HttpError(
      403,
      ERROR_CODES.forbidden,
      "This request came from another site and was blocked.",
    ),
  );
};
