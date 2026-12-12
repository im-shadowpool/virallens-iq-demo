"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { type SignInInput, signInSchema } from "@viq/shared";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { authErrorMessage, signIn } from "@/lib/auth-client";
import { AuthHeading, FormAlert, OrDivider } from "./auth-heading";
import { GoogleButton } from "./google-button";
import { PasswordInput } from "./password-input";

function safeNext(value: string | null) {
  return value?.startsWith("/app") ? value : "/app";
}

export function SignInForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [formError, setFormError] = useState<string | null>(null);
  // Arriving here after choosing a new password (also announced with a toast).
  const passwordReset = params.get("reset") === "done";

  useEffect(() => {
    if (params.get("error") === "google") setFormError("Google sign-in was cancelled or failed.");
  }, [params]);

  const form = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: SignInInput) {
    setFormError(null);
    const { error } = await signIn.email({
      ...values,
      callbackURL: `${window.location.origin}${next}`,
    });
    if (!error) {
      router.replace(next);
      return;
    }
    if (error.code === "EMAIL_NOT_VERIFIED") {
      router.push(`/check-email?email=${encodeURIComponent(values.email)}`);
      return;
    }
    setFormError(authErrorMessage(error.code, error.message));
  }

  return (
    <>
      <AuthHeading title="Welcome back">Sign in to ask your documents anything.</AuthHeading>
      {passwordReset ? (
        <div className="mb-6">
          <FormAlert tone="success">Password updated. Sign in with your new password.</FormAlert>
        </div>
      ) : null}
      <GoogleButton next={next} onError={setFormError} />
      <OrDivider />
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          <Controller
            name="email"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input
                  {...field}
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@company.com"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.error ? <FieldError errors={[fieldState.error]} /> : null}
              </Field>
            )}
          />
          <Controller
            name="password"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <div className="flex items-center justify-between">
                  <FieldLabel htmlFor="password">Password</FieldLabel>
                  <Link
                    href="/forgot-password"
                    className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <PasswordInput
                  {...field}
                  id="password"
                  autoComplete="current-password"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.error ? <FieldError errors={[fieldState.error]} /> : null}
              </Field>
            )}
          />
          {formError ? <FormAlert>{formError}</FormAlert> : null}
          <Button type="submit" size="lg" className="w-full" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? <Spinner /> : null}
            Sign in
          </Button>
        </FieldGroup>
      </form>
      <p className="mt-8 text-center text-muted-foreground">
        New here?{" "}
        <Link
          href="/sign-up"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </>
  );
}
