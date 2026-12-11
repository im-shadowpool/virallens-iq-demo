"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { WarningCircleIcon } from "@phosphor-icons/react";
import { PASSWORD_MIN, resetPasswordSchema } from "@viq/shared";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { authClient, authErrorMessage } from "@/lib/auth-client";
import { AuthHeading } from "./auth-heading";
import { PasswordInput } from "./password-input";

type Values = z.infer<typeof resetPasswordSchema>;

export function ResetPasswordForm() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get("token");
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<Values>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirm: "" },
  });

  if (!token || params.get("error")) {
    return (
      <div>
        <WarningCircleIcon size={40} weight="duotone" className="text-warning" />
        <h1 className="mt-5 text-3xl font-semibold tracking-[-0.03em]">This link has expired</h1>
        <p className="mt-3 text-muted-foreground">
          Reset links work once and only for an hour. Ask for a new one and use it straight away.
        </p>
        <Button size="lg" className="mt-8" asChild>
          <Link href="/forgot-password">Send a new link</Link>
        </Button>
      </div>
    );
  }

  async function onSubmit({ password }: Values) {
    setFormError(null);
    const { error } = await authClient.resetPassword({ newPassword: password, token: token ?? "" });
    if (error) {
      setFormError(authErrorMessage(error.code, error.message));
      return;
    }
    toast.success("Password updated. Sign in with your new password.");
    router.replace("/sign-in");
  }

  return (
    <>
      <AuthHeading title="Choose a new password">
        You'll be signed out on other devices for safety.
      </AuthHeading>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          <Controller
            name="password"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="password">New password</FieldLabel>
                <PasswordInput
                  {...field}
                  id="password"
                  autoComplete="new-password"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.error ? (
                  <FieldError errors={[fieldState.error]} />
                ) : (
                  <FieldDescription>At least {PASSWORD_MIN} characters.</FieldDescription>
                )}
              </Field>
            )}
          />
          <Controller
            name="confirm"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="confirm">Confirm password</FieldLabel>
                <PasswordInput
                  {...field}
                  id="confirm"
                  autoComplete="new-password"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.error ? <FieldError errors={[fieldState.error]} /> : null}
              </Field>
            )}
          />
          {formError ? (
            <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-destructive">
              {formError}
            </p>
          ) : null}
          <Button type="submit" size="lg" className="w-full" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? <Spinner /> : null}
            Update password
          </Button>
        </FieldGroup>
      </form>
    </>
  );
}
