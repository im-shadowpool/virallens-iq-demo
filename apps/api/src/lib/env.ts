import { z } from "zod";
import { loadRootEnv } from "./load-env";

loadRootEnv();

/** Empty strings in .env mean "not set". */
const optional = z.preprocess((v) => (v === "" ? undefined : v), z.string().min(1).optional());

const schema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().optional(),
    API_PORT: z.coerce.number().int().default(4000),
    WEB_URL: z.url().default("http://localhost:3000"),
    API_URL: z.url().default("http://localhost:4000"),

    DATABASE_URL: optional,
    DATABASE_URL_UNPOOLED: optional,

    BETTER_AUTH_SECRET: optional,
    BETTER_AUTH_URL: z.url().default("http://localhost:4000"),
    GOOGLE_CLIENT_ID: optional,
    GOOGLE_CLIENT_SECRET: optional,

    RESEND_API_KEY: optional,
    EMAIL_FROM: z.string().default("ViralLens IQ <no-reply@mail.iq.devshadow.space>"),

    R2_ACCOUNT_ID: optional,
    R2_ACCESS_KEY_ID: optional,
    R2_SECRET_ACCESS_KEY: optional,
    R2_BUCKET: z.string().default("virallens-iq-docs"),

    OPENAI_API_KEY: optional,
    OPENAI_CHAT_MODEL: z.string().default("gpt-5.4-mini"),
    OPENAI_FAST_MODEL: z.string().default("gpt-5.4-nano"),
    OPENAI_VISION_MODEL: z.string().default("gpt-5.4-mini"),
    OPENAI_EMBED_MODEL: z.string().default("text-embedding-3-small"),
    EMBEDDINGS_PROVIDER: z.enum(["local", "openai"]).default("local"),
    AI_DAILY_TOKEN_BUDGET: z.coerce.number().int().positive().default(2_000_000),
    /** Scanned pages read with OCR per document version (vision calls cost tokens). */
    OCR_MAX_PAGES: z.coerce.number().int().min(0).default(40),
    /** Research mode: web searches per day, app-wide. 0 turns research mode off. */
    WEB_SEARCH_DAILY_LIMIT: z.coerce.number().int().min(0).default(100),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV !== "production") return;
    const required = [
      "DATABASE_URL",
      "BETTER_AUTH_SECRET",
      "RESEND_API_KEY",
      "R2_ACCOUNT_ID",
      "R2_ACCESS_KEY_ID",
      "R2_SECRET_ACCESS_KEY",
      "OPENAI_API_KEY",
    ] as const;
    for (const key of required) {
      if (!env[key])
        ctx.addIssue({ code: "custom", path: [key], message: "required in production" });
    }
  });

/**
 * Host dashboards keep the quotes a .env file uses (EMAIL_FROM="Name <a@b.c>"), which broke
 * every email once. Strips one matching pair, and stray whitespace from pasting.
 */
export function unquote(value: string): string {
  const trimmed = value.trim();
  return /^(["'])[\s\S]*\1$/.test(trimmed) ? trimmed.slice(1, -1) : trimmed;
}

const parsed = schema.safeParse(
  Object.fromEntries(
    Object.entries(process.env).map(([key, value]) => [key, unquote(value ?? "")]),
  ),
);
if (!parsed.success) {
  // Print only variable names, never values.
  console.error(`Invalid environment variables:\n${z.prettifyError(parsed.error)}`);
  process.exit(1);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === "production";

/** Which optional services have their keys filled in. */
export const configured = {
  database: Boolean(env.DATABASE_URL),
  storage: Boolean(env.R2_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY),
  email: Boolean(env.RESEND_API_KEY),
  ai: Boolean(env.OPENAI_API_KEY),
  googleAuth: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
} as const;
