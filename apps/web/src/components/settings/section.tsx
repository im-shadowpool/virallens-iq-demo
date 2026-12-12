import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * One group of settings, flat like ChatGPT's: an optional small heading, then rows divided by
 * hairlines. No boxes inside the popup.
 */
export function SettingsSection({
  title,
  description,
  children,
  className,
  danger,
}: {
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Red heading, for irreversible actions. */
  danger?: boolean;
}) {
  return (
    <section className={cn("min-w-0", className)}>
      {title ? (
        <header className="pt-2 pb-1">
          <h3
            className={cn(
              "flex items-center gap-1.5 text-sm font-medium",
              danger ? "text-destructive" : "text-muted-foreground",
            )}
          >
            {title}
          </h3>
          {description ? (
            <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
          ) : null}
        </header>
      ) : null}
      <div className="divide-y">{children}</div>
    </section>
  );
}

/** A label (and a line of help) on the left, the control on the right. Stacks on narrow screens. */
export function SettingsRow({
  label,
  description,
  htmlFor,
  children,
  className,
}: {
  label: string;
  description?: ReactNode;
  htmlFor?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-h-14 flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6",
        className,
      )}
    >
      <div className="min-w-0">
        {htmlFor ? <label htmlFor={htmlFor}>{label}</label> : <p>{label}</p>}
        {description ? <p className="mt-0.5 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {children ? (
        // One size for every control in a row: compact pills, right edges lined up.
        <div className="flex shrink-0 items-center justify-end gap-2 sm:max-w-[60%] [&_[data-slot=button]]:h-8 [&_[data-slot=button]]:rounded-full [&_[data-slot=button]]:px-3.5">
          {children}
        </div>
      ) : null}
    </div>
  );
}
