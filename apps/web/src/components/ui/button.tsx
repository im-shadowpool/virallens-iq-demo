import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost";

const styles: Record<Variant, string> = {
  primary: "bg-accent text-accent-ink hover:bg-accent-hover shadow-[var(--shadow-soft)]",
  secondary: "border border-line-strong bg-surface text-ink hover:bg-surface-2",
  ghost: "text-ink-2 hover:bg-surface-2 hover:text-ink",
};

/** Buttons use the control radius (10px) everywhere. Text is 16px. */
export function buttonClasses(variant: Variant = "primary", className?: string) {
  return cn(
    "inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-control)] px-5 text-base font-medium",
    "transition-[background-color,transform,box-shadow] duration-200 ease-[var(--ease-out-expo)] active:scale-[0.98]",
    "disabled:pointer-events-none disabled:opacity-50",
    styles[variant],
    className,
  );
}

export function Button({
  variant = "primary",
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return <button type={type} className={buttonClasses(variant, className)} {...props} />;
}
