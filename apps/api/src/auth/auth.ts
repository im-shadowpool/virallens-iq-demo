import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { haveIBeenPwned } from "better-auth/plugins/haveibeenpwned";
import { getDb } from "../db/client";
import { account, session, user, verification } from "../db/schema";
import { configured, env, isProduction } from "../lib/env";
import { purgeUserData } from "../services/account";
import { sendEmail } from "../services/email/send";
import { resetPasswordTemplate, verifyEmailTemplate } from "../services/email/templates";

function createAuth() {
  return betterAuth({
    appName: "ViralLens IQ",
    baseURL: env.BETTER_AUTH_URL,
    basePath: "/api/auth",
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [env.WEB_URL],
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: { user, session, account, verification },
    }),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ url, user: u }) => {
        await sendEmail({ to: u.email, ...resetPasswordTemplate(url) });
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      expiresIn: 60 * 60 * 24,
      sendVerificationEmail: async ({ url, user: u }) => {
        await sendEmail({ to: u.email, ...verifyEmailTemplate(u.name, url) });
      },
    },
    socialProviders:
      configured.googleAuth && env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
        ? {
            google: {
              clientId: env.GOOGLE_CLIENT_ID,
              clientSecret: env.GOOGLE_CLIENT_SECRET,
              prompt: "select_account",
            },
          }
        : {},
    user: {
      // Settings › Account › Delete account. Needs the password (email accounts) or a session
      // started in the last day (Google accounts). Files and rows go first, in purgeUserData.
      deleteUser: {
        enabled: true,
        beforeDelete: async (u) => {
          await purgeUserData(u.id);
        },
      },
    },
    account: {
      // Signing in with Google using an email that already has a password account links the two.
      accountLinking: { enabled: true, trustedProviders: ["google"] },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 60,
      customRules: {
        "/sign-in/email": { window: 60, max: 8 },
        "/sign-up/email": { window: 60, max: 5 },
        "/request-password-reset": { window: 60, max: 3 },
        "/send-verification-email": { window: 60, max: 3 },
        "/delete-user": { window: 60, max: 5 },
        "/change-password": { window: 60, max: 5 },
      },
    },
    // Refuses passwords that appear in known breaches (k-anonymity: only a hash prefix is sent).
    plugins: [haveIBeenPwned()],
    advanced: {
      cookiePrefix: "viq",
      // Render sits behind Cloudflare, which sets cf-connecting-ip itself. Without it the rate
      // limits above can't tell visitors apart and everyone shares one.
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip", "x-forwarded-for"] },
      useSecureCookies: isProduction,
      defaultCookieAttributes: { sameSite: "lax", httpOnly: true },
      // In production web (iq.devshadow.space) and API (api.iq.devshadow.space) share this cookie
      // domain, so the web app can see the session too. Locally, both are on localhost.
      crossSubDomainCookies: isProduction
        ? { enabled: true, domain: new URL(env.WEB_URL).hostname }
        : { enabled: false },
    },
  });
}

let instance: ReturnType<typeof createAuth> | undefined;

/** Created on first use so the API can boot (and /health can answer) before .env is complete. */
export function getAuth() {
  instance ??= createAuth();
  return instance;
}
