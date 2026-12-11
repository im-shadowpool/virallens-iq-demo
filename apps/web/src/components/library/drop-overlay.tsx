import { CloudArrowUpIcon } from "@phosphor-icons/react";

export function DropOverlay({ show, label = "Drop to upload" }: { show: boolean; label?: string }) {
  if (!show) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center bg-primary/10 p-6 backdrop-blur-sm animate-in fade-in-0">
      <div className="grid w-full max-w-md place-items-center rounded-3xl border-2 border-dashed border-primary bg-background/90 px-8 py-14 text-center shadow-[var(--shadow-lift)]">
        <CloudArrowUpIcon weight="duotone" className="size-12 text-primary" />
        <p className="mt-4 text-xl font-semibold">{label}</p>
        <p className="mt-1 text-muted-foreground">
          PDF, Word, text, Markdown or a photo, up to 25 MB each
        </p>
      </div>
    </div>
  );
}
