"use client";

import { CloudCheckIcon } from "@phosphor-icons/react";
import type { StorageUsage } from "@viq/shared";
import Link from "next/link";
import { formatBytes } from "@/components/library/format";
import { Skeleton } from "@/components/ui/skeleton";
import { useStorage } from "@/hooks/use-account";
import { cn } from "@/lib/utils";

export const usedShare = (u: Pick<StorageUsage, "usedBytes" | "quotaBytes">) =>
  Math.min(1, u.usedBytes / u.quotaBytes);

/** A thin meter; turns to the warning colour past 90%. Decorative: the figures are always written beside it. */
export function MeterBar({ share, className }: { share: number; className?: string }) {
  return (
    <div className={cn("h-1.5 overflow-hidden rounded-full bg-muted", className)} aria-hidden>
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-700 motion-reduce:transition-none",
          share >= 0.9 ? "bg-warning" : "bg-primary",
        )}
        style={{ width: `${Math.max(share * 100, share > 0 ? 1.5 : 0)}%` }}
      />
    </div>
  );
}

/** Sidebar footer: private cloud usage at a glance, linking to the storage settings. */
export function SidebarStorage() {
  const { data, isPending, error } = useStorage();
  if (error) return null;
  return (
    <Link
      href="/app/settings?tab=storage"
      className="block rounded-lg px-2 py-2 transition-colors hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-ring group-data-[collapsible=icon]:hidden"
    >
      <span className="flex items-center gap-1.5 text-sm font-medium">
        <CloudCheckIcon className="size-4 text-primary" /> Private storage
      </span>
      {isPending || !data ? (
        <Skeleton className="mt-2 h-1.5 w-full" />
      ) : (
        <>
          <MeterBar share={usedShare(data)} className="mt-2" />
          <span className="mt-1.5 block text-sm text-sidebar-foreground/70">
            {formatBytes(data.usedBytes)} of {formatBytes(data.quotaBytes)} used
          </span>
        </>
      )}
    </Link>
  );
}
