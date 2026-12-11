import { ERROR_CODES } from "@viq/shared";
import { fromNodeHeaders } from "better-auth/node";
import type { NextFunction, Request, Response } from "express";
import { getAuth } from "../auth/auth";
import { HttpError } from "../lib/errors";

export type AuthedUser = { id: string; email: string; name: string };

declare global {
  namespace Express {
    interface Request {
      user?: AuthedUser;
    }
  }
}

/** Rejects requests without a valid, email-verified session. Sets req.user. */
export async function requireUser(req: Request, _res: Response, next: NextFunction) {
  const result = await getAuth().api.getSession({ headers: fromNodeHeaders(req.headers) });
  if (!result) throw new HttpError(401, ERROR_CODES.unauthorized, "Please sign in.");
  if (!result.user.emailVerified) {
    throw new HttpError(403, ERROR_CODES.forbidden, "Please confirm your email first.");
  }
  req.user = { id: result.user.id, email: result.user.email, name: result.user.name };
  next();
}

/** Narrow req.user after requireUser has run. */
export function currentUser(req: Request): AuthedUser {
  if (!req.user) throw new HttpError(401, ERROR_CODES.unauthorized, "Please sign in.");
  return req.user;
}
