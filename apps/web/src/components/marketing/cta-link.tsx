import { ArrowRightIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Homepage call-to-action. Pill shaped with an arrow chip and a light sweep on hover, so it reads
 * as the one thing to click. The dashboard keeps the plain shadcn Button.
 */
export function CtaLink({
  href,
  children,
  variant = "primary",
  className,
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary";
  className?: string;
}) {
  if (variant === "secondary") {
    return (
      <Link
        href={href}
        className={cn(
          "inline-flex h-12 items-center gap-2 rounded-full border bg-background/70 px-6 font-medium backdrop-blur transition-colors duration-200 hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          className,
        )}
      >
        {children}
      </Link>
    );
  }
  return (
    <Link
      href={href}
      className={cn(
        "group relative inline-flex h-12 items-center gap-3 overflow-hidden rounded-full bg-primary pr-1.5 pl-6 font-semibold text-primary-foreground",
        "shadow-[inset_0_1px_0_0_rgb(255_255_255/0.25),0_12px_32px_-12px_var(--primary)]",
        "transition-[translate,box-shadow] duration-300 ease-(--ease-out-expo) hover:-translate-y-0.5 hover:shadow-[inset_0_1px_0_0_rgb(255_255_255/0.3),0_18px_40px_-12px_var(--primary)] active:translate-y-0",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "before:absolute before:inset-y-0 before:-left-1/2 before:w-1/3 before:-skew-x-12 before:bg-white/20 before:blur-md before:transition-[left] before:duration-700 before:ease-(--ease-out-expo) hover:before:left-[120%]",
        className,
      )}
    >
      <span className="relative">{children}</span>
      <span className="relative grid size-9 place-items-center rounded-full bg-white/15 transition-transform duration-300 ease-(--ease-out-expo) group-hover:translate-x-0.5">
        <ArrowRightIcon weight="bold" className="size-4" />
      </span>
    </Link>
  );
}
