import { Resend } from "resend";
import { env } from "../../lib/env";
import { HttpError } from "../../lib/errors";
import { logger } from "../../lib/logger";

let client: Resend | undefined;

type Email = { to: string; subject: string; html: string; text: string };

/** Sends one transactional email through Resend. Logs ids only, never addresses or content. */
export async function sendEmail(email: Email): Promise<void> {
  if (!env.RESEND_API_KEY) throw HttpError.notConfigured("Email");
  client ??= new Resend(env.RESEND_API_KEY);
  const { data, error } = await client.emails.send({ from: env.EMAIL_FROM, ...email });
  if (error) {
    logger.error({ code: error.name }, "email send failed");
    throw new Error(`Email could not be sent: ${error.message}`);
  }
  logger.info({ emailId: data?.id }, "email sent");
}
