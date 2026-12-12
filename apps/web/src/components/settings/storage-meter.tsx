"use client";

import { CloudCheckIcon } from "@phosphor-icons/react";
import type { StorageUsage } from "@viq/shared";
import { useShell } from "@/components/app/shell-context";
import { formatBytes } from "@/components/library/format";
import { AnimatedIcon } from "@/components/site/animated-icon";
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

/** Sidebar footer: private cloud usage at a glance; opens Settings › Storage. */
export function SidebarStorage() {
  const { data, isPending, error } = useStorage();
  const { openSettings } = useShell();
  if (error) return null;
  return (
    <button
      type="button"
      onClick={() => openSettings("storage")}
      className="group block w-full rounded-lg px-2 py-2 text-left transition-colors hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-ring group-data-[collapsible=icon]/sidebar:hidden"
    >
      <span className="flex items-center gap-1.5 text-sm font-medium">
        <AnimatedIcon icon={CloudCheckIcon} motion="pop" size={16} className="text-primary" />
        Private storage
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
    </button>
  );
}
