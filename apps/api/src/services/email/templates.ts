/**
 * Transactional email templates. Inline styles only (email clients ignore stylesheets).
 * Kept plain and readable: one message, one button, the raw link as a fallback.
 */

const BRAND = "#2F5BEA";
const INK = "#1F2330";
const MUTED = "#5B6170";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function layout({
  heading,
  body,
  cta,
  url,
  footnote,
}: Record<"heading" | "body" | "cta" | "url" | "footnote", string>) {
  const safeUrl = escapeHtml(url);
  return `<!doctype html>
<html><body style="margin:0;background:#F4F6FA;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:${INK}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#FFFFFF;border:1px solid #E3E6EE;border-radius:18px;padding:40px">
<tr><td style="font-size:17px;font-weight:600;letter-spacing:-0.01em">ViralLens <span style="color:${BRAND}">IQ</span></td></tr>
<tr><td style="padding-top:28px;font-size:24px;line-height:1.3;font-weight:600;letter-spacing:-0.02em">${heading}</td></tr>
<tr><td style="padding-top:12px;font-size:16px;line-height:1.6;color:${MUTED}">${body}</td></tr>
<tr><td style="padding-top:28px"><a href="${safeUrl}" style="display:inline-block;background:${BRAND};color:#FFFFFF;text-decoration:none;font-size:16px;font-weight:600;padding:12px 22px;border-radius:10px">${cta}</a></td></tr>
<tr><td style="padding-top:28px;font-size:14px;line-height:1.6;color:${MUTED}">${footnote}<br><br>If the button doesn't work, paste this link into your browser:<br><a href="${safeUrl}" style="color:${BRAND};word-break:break-all">${safeUrl}</a></td></tr>
</table>
</td></tr></table>
</body></html>`;
}

export function verifyEmailTemplate(name: string, url: string) {
  return {
    subject: "Confirm your email for ViralLens IQ",
    html: layout({
      heading: `Welcome, ${escapeHtml(name.split(" ")[0] || "there")}`,
      body: "Confirm your email address to start uploading documents and asking questions.",
      cta: "Confirm email",
      url,
      footnote:
        "This link expires in 24 hours. If you didn't create an account, you can ignore this email.",
    }),
    text: `Confirm your email for ViralLens IQ: ${url}\n\nThis link expires in 24 hours.`,
  };
}

export function resetPasswordTemplate(url: string) {
  return {
    subject: "Reset your ViralLens IQ password",
    html: layout({
      heading: "Reset your password",
      body: "Someone (hopefully you) asked to reset the password for this account.",
      cta: "Choose a new password",
      url,
      footnote:
        "This link expires in 1 hour and works once. If you didn't ask for this, your password is unchanged.",
    }),
    text: `Reset your ViralLens IQ password: ${url}\n\nThis link expires in 1 hour.`,
  };
}
