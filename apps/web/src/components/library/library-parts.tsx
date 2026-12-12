import { ArrowClockwiseIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

/** Library screens are wider than the reading column so the grid has room. */
export const LIBRARY_WIDTH = "mx-auto w-full max-w-6xl px-4 md:px-8";

export function SectionHeading({
  children,
  count,
  action,
}: {
  children: string;
  count?: number;
  /** A small button on the right, e.g. "New chat". */
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-3 flex min-h-8 items-center justify-between gap-3">
      <h2 className="flex items-baseline gap-2 font-semibold">
        {children}
        {count !== undefined ? (
          <span className="text-sm font-normal text-muted-foreground">{count}</span>
        ) : null}
      </h2>
      {action}
    </div>
  );
}

export function ErrorPanel({
  title,
  message,
  onRetry,
  busy,
}: {
  title: string;
  message: string;
  onRetry: () => void;
  busy?: boolean;
}) {
  return (
    <div
      role="alert"
      className="grid place-items-center rounded-2xl border border-dashed px-6 py-14 text-center rise"
    >
      <WarningCircleIcon weight="duotone" className="size-10 text-warning" />
      <p className="mt-3 text-lg font-medium">{title}</p>
      <p className="mt-1 max-w-md text-muted-foreground">{message}</p>
      <Button variant="outline" className="mt-5" onClick={onRetry} disabled={busy}>
        <ArrowClockwiseIcon /> Try again
      </Button>
    </div>
  );
}
