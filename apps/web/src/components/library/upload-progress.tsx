import { CloudArrowUpIcon } from "@phosphor-icons/react";
import { Progress } from "@/components/ui/progress";

export type UploadState = { label: string; progress: number };

export function UploadProgress({ state }: { state: UploadState | null }) {
  if (!state) return null;
  const pct = Math.round(state.progress * 100);
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-4 rounded-2xl border bg-card p-4 animate-in fade-in-0 slide-in-from-top-2"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
        <CloudArrowUpIcon weight="duotone" className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex justify-between gap-3">
          <p className="truncate font-medium">{state.label}</p>
          <span className="font-mono text-sm text-muted-foreground">
            {pct < 100 ? `${pct}%` : "Saving…"}
          </span>
        </div>
        <Progress value={pct} className="mt-2 h-1.5" />
      </div>
    </div>
  );
}
