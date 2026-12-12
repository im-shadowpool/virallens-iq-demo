"use client";

import { GoogleLogoIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { signIn } from "@/lib/auth-client";

export function GoogleButton({
  next = "/app",
  onError,
}: {
  next?: string;
  /** Also show the failure in the form, where it can't be missed. */
  onError?: (message: string) => void;
}) {
  const [pending, setPending] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      className="w-full"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        const origin = window.location.origin;
        const { error } = await signIn.social({
          provider: "google",
          callbackURL: `${origin}${next}`,
          errorCallbackURL: `${origin}/sign-in?error=google`,
        });
        if (error) {
          setPending(false);
          const message = "Google sign-in didn't start. Please try again.";
          toast.error(message);
          onError?.(message);
        }
      }}
    >
      {pending ? <Spinner /> : <GoogleLogoIcon weight="bold" />}
      Continue with Google
    </Button>
  );
}
