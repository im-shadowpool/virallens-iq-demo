import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthSkeleton } from "@/components/auth/auth-skeleton";
import { CheckEmail } from "@/components/auth/check-email";

export const metadata: Metadata = { title: "Check your email" };

export default function Page() {
  return (
    <Suspense fallback={<AuthSkeleton />}>
      <CheckEmail />
    </Suspense>
  );
}
