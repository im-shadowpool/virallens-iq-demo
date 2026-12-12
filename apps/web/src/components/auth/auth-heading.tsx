import { CheckCircleIcon, WarningCircleIcon } from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";

export function AuthHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-8">
      <h1 className="font-display text-[2rem] leading-[1.1] font-semibold tracking-[-0.035em] text-balance">
        {title}
      </h1>
      {children ? <p className="mt-2.5 leading-relaxed text-muted-foreground">{children}</p> : null}
    </div>
  );
}

export function OrDivider() {
  return (
    <div className="my-6 flex items-center gap-3 text-sm text-subtle-foreground">
      <span className="h-px flex-1 bg-border" />
      or
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

/**
 * A form-level message, set like a correction slip on the page. Anything we also announce with a
 * toast shows here too, because a toast is easy to miss.
 */
export function FormAlert({
  children,
  tone = "error",
}: {
  children: ReactNode;
  tone?: "error" | "success";
}) {
  const success = tone === "success";
  const Icon = success ? CheckCircleIcon : WarningCircleIcon;
  return (
    <p
      role={success ? "status" : "alert"}
      className={
        success
          ? "flex items-start gap-2.5 rounded-[10px] bg-success/8 px-3.5 py-3 text-success ring-1 ring-success/20"
          : "flex items-start gap-2.5 rounded-[10px] bg-destructive/8 px-3.5 py-3 text-destructive ring-1 ring-destructive/20"
      }
    >
      <Icon weight="fill" className="mt-0.5 size-5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}
