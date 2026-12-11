"use client";

import { ArrowClockwiseIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { useSession } from "@/lib/auth-client";
import { AppSidebar } from "./app-sidebar";

const TITLES: Record<string, string> = {
  "/app": "Library",
  "/app/ask": "Ask",
  "/app/settings": "Settings",
  "/app/notes": "Notes",
};

function ConnectionError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="grid min-h-[60dvh] place-items-center p-6">
      <div className="max-w-sm text-center">
        <WarningCircleIcon size={40} weight="duotone" className="mx-auto text-warning" />
        <h2 className="mt-4 text-xl font-semibold">We can't reach ViralLens IQ</h2>
        <p className="mt-2 text-muted-foreground">
          The server didn't answer. It may be waking up; this can take up to a minute on our free
          hosting.
        </p>
        <Button className="mt-6" onClick={onRetry}>
          <ArrowClockwiseIcon /> Try again
        </Button>
      </div>
    </div>
  );
}

/**
 * Dashboard frame. Always renders the page (Next validates every segment for instant
 * navigation), while the session is confirmed on the API in the background: cookies can
 * outlive sessions, so a missing session sends you to sign-in.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { data, isPending, error, refetch } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isPending && !error && !data) {
      router.replace(`/sign-in?next=${encodeURIComponent(pathname + window.location.search)}`);
    }
  }, [isPending, error, data, router, pathname]);

  return (
    <SidebarProvider>
      <AppSidebar user={data?.user} />
      <SidebarInset>
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/85 px-4 backdrop-blur">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-1 data-[orientation=vertical]:h-5" />
          <h1 className="font-medium">
            {TITLES[pathname] ??
              (pathname.startsWith("/app/documents")
                ? "Document"
                : pathname.startsWith("/app/spaces")
                  ? "Spaces"
                  : "ViralLens IQ")}
          </h1>
        </header>
        {error ? <ConnectionError onRetry={() => refetch()} /> : null}
        <div className={error ? "hidden" : "flex-1"}>{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
