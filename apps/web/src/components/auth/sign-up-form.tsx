"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { PASSWORD_MIN, type SignUpInput, signUpSchema } from "@viq/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { authErrorMessage, signUp } from "@/lib/auth-client";
import { AuthHeading, OrDivider } from "./auth-heading";
import { GoogleButton } from "./google-button";
import { PasswordInput } from "./password-input";

export function SignUpForm() {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  async function onSubmit(values: SignUpInput) {
    setFormError(null);
    const { error } = await signUp.email({
      ...values,
      callbackURL: `${window.location.origin}/app`,
    });
    if (error) {
      setFormError(authErrorMessage(error.code, error.message));
      return;
    }
    router.push(`/check-email?email=${encodeURIComponent(values.email)}`);
  }

  return (
    <>
      <AuthHeading title="Create your account">
        Free while we're in preview. Your documents stay private to you.
      </AuthHeading>
      <GoogleButton />
      <OrDivider />
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          <Controller
            name="name"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="name">Name</FieldLabel>
                <Input {...field} id="name" autoComplete="name" aria-invalid={fieldState.invalid} />
                {fieldState.error ? <FieldError errors={[fieldState.error]} /> : null}
              </Field>
            )}
          />
          <Controller
            name="email"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="email">Work email</FieldLabel>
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
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <PasswordInput
                  {...field}
                  id="password"
                  autoComplete="new-password"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.error ? (
                  <FieldError errors={[fieldState.error]} />
                ) : (
                  <FieldDescription>
                    At least {PASSWORD_MIN} characters. A short phrase works well.
                  </FieldDescription>
                )}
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
            Create account
          </Button>
        </FieldGroup>
      </form>
      <p className="mt-8 text-center text-muted-foreground">
        Already have an account?{" "}
        <Link
          href="/sign-in"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </>
  );
}
