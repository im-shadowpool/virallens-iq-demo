"use client";

import { GoogleLogoIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { signIn } from "@/lib/auth-client";

export function GoogleButton({ next = "/app" }: { next?: string }) {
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
          toast.error("Google sign-in didn't start. Please try again.");
        }
      }}
    >
      {pending ? <Spinner /> : <GoogleLogoIcon weight="bold" />}
      Continue with Google
    </Button>
  );
}
