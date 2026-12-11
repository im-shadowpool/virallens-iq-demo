import { createAuthClient } from "better-auth/react";
import { publicEnv } from "./public-env";

/** Talks to Better Auth on the API. Cookies are httpOnly; `include` sends them cross-port locally. */
export const authClient = createAuthClient({
  baseURL: publicEnv.apiUrl,
  basePath: "/api/auth",
  fetchOptions: { credentials: "include" },
});

export const { useSession, signIn, signUp, signOut } = authClient;

/** Better Auth error codes → words people understand. */
export function authErrorMessage(code: string | undefined, fallback?: string): string {
  switch (code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "That email and password don't match.";
    case "EMAIL_NOT_VERIFIED":
      return "Confirm your email first. We've just sent you a fresh link.";
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "An account with this email already exists. Try signing in.";
    case "PASSWORD_COMPROMISED":
      return "This password has appeared in a data breach. Please choose another.";
    case "PASSWORD_TOO_SHORT":
      return "Use at least 10 characters.";
    case "INVALID_TOKEN":
      return "This link has expired or was already used. Ask for a new one.";
    default:
      return fallback || "Something went wrong. Please try again.";
  }
}
