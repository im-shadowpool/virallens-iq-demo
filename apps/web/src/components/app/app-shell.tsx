"use client";

import {
  ArrowClockwiseIcon,
  NotePencilIcon,
  SidebarSimpleIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { SettingsDialog } from "@/components/settings/settings-view";
import { Button } from "@/components/ui/button";
import { SidebarInset, SidebarProvider, useSidebar } from "@/components/ui/sidebar";
import { useSession } from "@/lib/auth-client";
import { AppSidebar } from "./app-sidebar";
import { ShellProvider, useShell } from "./shell-context";

function ConnectionError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="grid min-h-[60dvh] place-items-center p-6">
      <div className="max-w-sm text-center rise">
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
 * Phones only: the sidebar is a drawer there, so something has to open it. Shows the page's
 * name and a new-chat shortcut. On larger screens the sidebar holds its own toggle and there is
 * no top bar at all.
 */
function PhoneBar() {
  const { toggleSidebar } = useSidebar();
  const { title } = useShell();
  return (
    <header className="sticky top-0 z-30 flex h-12 items-center gap-1 border-b bg-background/85 px-2 backdrop-blur md:hidden">
      <Button variant="ghost" size="icon-sm" onClick={toggleSidebar} aria-label="Open sidebar">
        <SidebarSimpleIcon className="size-[18px]" />
      </Button>
      <p className="min-w-0 flex-1 truncate px-1 font-medium">{title ?? "ViralLens IQ"}</p>
      <Button variant="ghost" size="icon-sm" asChild>
        <Link href="/app/ask" aria-label="New chat">
          <NotePencilIcon className="size-[18px]" />
        </Link>
      </Button>
    </header>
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
    <ShellProvider>
      <SidebarProvider>
        <AppSidebar user={data?.user} />
        <SidebarInset className="min-w-0">
          <PhoneBar />
          {error ? <ConnectionError onRetry={() => refetch()} /> : null}
          <div className={error ? "hidden" : "flex min-h-0 flex-1 flex-col"}>{children}</div>
        </SidebarInset>
        <SettingsDialog />
      </SidebarProvider>
    </ShellProvider>
  );
}
