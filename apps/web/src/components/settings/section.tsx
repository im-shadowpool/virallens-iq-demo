import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** One settings group: a heading, a line of explanation, then rows. */
export function SettingsSection({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl border bg-card", className)}>
      <header className="border-b px-5 py-4">
        <h3 className="font-semibold">{title}</h3>
        {description ? <p className="mt-0.5 text-muted-foreground">{description}</p> : null}
      </header>
      <div className="divide-y">{children}</div>
    </section>
  );
}

/** A label and description on the left, the control on the right (stacked on phones). */
export function SettingsRow({
  label,
  description,
  htmlFor,
  children,
}: {
  label: string;
  description?: ReactNode;
  htmlFor?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0">
        {htmlFor ? (
          <label htmlFor={htmlFor} className="font-medium">
            {label}
          </label>
        ) : (
          <p className="font-medium">{label}</p>
        )}
        {description ? <p className="text-muted-foreground">{description}</p> : null}
      </div>
      {children ? <div className="shrink-0">{children}</div> : null}
    </div>
  );
}
