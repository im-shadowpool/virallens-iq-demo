import type { Metadata } from "next";
import { type ReactNode, Suspense } from "react";
import { AppShell } from "@/components/app/app-shell";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: { default: "Library", template: "%s · ViralLens IQ" },
  robots: { index: false },
};

function ShellFallback() {
  return (
    <div
      className="flex min-h-[100dvh]"
      role="status"
      aria-busy="true"
      aria-label="Loading your workspace"
    >
      <div className="hidden w-64 border-r bg-sidebar p-3 md:block">
        <Skeleton className="h-8 w-36" />
        <div className="mt-8 space-y-2">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </div>
      </div>
      <div className="flex-1 p-8">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="mt-6 h-64 w-full rounded-2xl" />
      </div>
    </div>
  );
}

export default function AppLayout({ children }: { children: ReactNode }) {
  // The URL (pathname, params) is only known per request on dynamic routes, so it streams in.
  return (
    <Suspense fallback={<ShellFallback />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
