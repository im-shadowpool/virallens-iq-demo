"use client";

import { EnvelopeSimpleIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { authClient, authErrorMessage } from "@/lib/auth-client";
import { FormAlert } from "./auth-heading";

const COOLDOWN = 60;

export function CheckEmail() {
  const email = useSearchParams().get("email") ?? "";
  const [wait, setWait] = useState(COOLDOWN);
  const [sending, setSending] = useState(false);
  /** The resend result, shown on the page as well as in a toast. */
  const [notice, setNotice] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function resend() {
    setSending(true);
    setNotice(null);
    const { error } = await authClient.sendVerificationEmail({
      email,
      callbackURL: `${window.location.origin}/app`,
    });
    setSending(false);
    if (error) {
      const text = authErrorMessage(error.code, error.message);
      toast.error(text);
      setNotice({ tone: "error", text });
      return;
    }
    const text = "Sent. Check your inbox (and spam folder).";
    toast.success(text);
    setNotice({ tone: "success", text });
    setWait(COOLDOWN);
  }

  return (
    <div>
      <div className="grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary">
        <EnvelopeSimpleIcon size={28} weight="duotone" />
      </div>
      <h1 className="mt-6 font-display text-[2rem] leading-[1.1] font-semibold tracking-[-0.035em]">
        Check your email
      </h1>
      <p className="mt-3 text-muted-foreground">
        We sent a confirmation link to{" "}
        {email ? <span className="font-medium text-foreground">{email}</span> : "your inbox"}. Open
        it to finish setting up your account. The link works for 24 hours.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Button
          variant="outline"
          size="lg"
          onClick={resend}
          disabled={!email || sending || wait > 0}
        >
          {wait > 0 ? `Resend in ${wait}s` : "Resend link"}
        </Button>
        <Button variant="ghost" size="lg" asChild>
          <Link href="/sign-in">Back to sign in</Link>
        </Button>
      </div>
      {notice ? (
        <div className="mt-6">
          <FormAlert tone={notice.tone}>{notice.text}</FormAlert>
        </div>
      ) : null}
    </div>
  );
}
