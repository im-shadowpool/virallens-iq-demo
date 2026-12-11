import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckEmail } from "@/components/auth/check-email";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Check your email" };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <CheckEmail />
    </Suspense>
  );
}
