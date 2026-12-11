"use client";

import { CheckCircleIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { PROCESSING_STATUSES, type VersionSummary } from "@viq/shared";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { overallProgress, STAGE_LABEL } from "./format";

export function ProcessingStatus({
  version,
  className,
}: {
  version: VersionSummary;
  className?: string;
}) {
  if (PROCESSING_STATUSES.includes(version.status)) {
    const pct = overallProgress(version);
    return (
      <div className={cn("w-full max-w-56", className)} role="status" aria-live="polite">
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="text-muted-foreground">{STAGE_LABEL[version.status]}</span>
          <span className="font-mono text-sm text-subtle-foreground">{pct}%</span>
        </div>
        <Progress value={pct} className="mt-1.5 h-1.5" aria-label={`Processing, ${pct}%`} />
      </div>
    );
  }
  if (version.status === "failed") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 text-sm font-medium text-destructive",
          className,
        )}
      >
        <WarningCircleIcon weight="fill" className="size-4" /> Failed
      </span>
    );
  }
  return (
    <span
      className={cn("inline-flex items-center gap-1.5 text-sm font-medium text-success", className)}
    >
      <CheckCircleIcon weight="fill" className="size-4" /> Ready
    </span>
  );
}
