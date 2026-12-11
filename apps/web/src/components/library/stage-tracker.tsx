import { CheckIcon } from "@phosphor-icons/react";
import type { VersionStatus } from "@viq/shared";
import { cn } from "@/lib/utils";

const STAGES: { key: VersionStatus; label: string }[] = [
  { key: "parsing", label: "Read" },
  { key: "chunking", label: "Split" },
  { key: "embedding", label: "Index" },
  { key: "briefing", label: "Brief" },
  { key: "ready", label: "Ready" },
];

/** Where a version is in the pipeline: done steps are checked, the current one pulses. */
export function StageTracker({ status, progress }: { status: VersionStatus; progress: number }) {
  const at = status === "queued" ? -1 : STAGES.findIndex((s) => s.key === status);
  return (
    <ol className="flex items-center gap-2" aria-label="Processing steps">
      {STAGES.map((s, i) => {
        const done = i < at || status === "ready";
        const current = i === at && status !== "ready";
        return (
          <li key={s.key} className="flex flex-1 items-center gap-2">
            <span
              className={cn(
                "relative grid size-8 shrink-0 place-items-center rounded-full border text-sm font-medium transition-colors",
                done && "border-primary bg-primary text-primary-foreground",
                current && "border-primary text-primary",
                !done && !current && "text-subtle-foreground",
              )}
              aria-current={current ? "step" : undefined}
            >
              {current ? (
                <span className="absolute inset-0 animate-ping rounded-full border border-primary/50 motion-reduce:hidden" />
              ) : null}
              {done ? <CheckIcon weight="bold" className="size-4" /> : i + 1}
            </span>
            <span
              className={cn(
                "hidden text-sm sm:block",
                current ? "font-medium" : "text-muted-foreground",
              )}
            >
              {s.label}
              {current && s.key === "embedding" ? ` ${progress}%` : ""}
            </span>
            {i < STAGES.length - 1 ? (
              <span className={cn("h-px flex-1", done ? "bg-primary" : "bg-border")} aria-hidden />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
