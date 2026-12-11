import { ArrowDownIcon, ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import type { ReactNode } from "react";
import { AnimatedIcon } from "@/components/site/animated-icon";
import { cn } from "@/lib/utils";

/**
 * Homepage call to action. A pill whose label rolls to a fresh copy on hover while the arrow leaves
 * through the corner and a new one arrives: it reads as "go", not as decoration. Pressing sinks it
 * slightly. The dashboard keeps the plain shadcn Button.
 */
export function CtaLink({
  href,
  children,
  variant = "primary",
  size = "lg",
  className,
}: {
  href: string;
  children: string;
  variant?: "primary" | "secondary" | "light";
  size?: "md" | "lg";
  className?: string;
}) {
  const external = href.startsWith("#");
  const tones = {
    primary: "bg-indigo text-cream hover:bg-indigo-deep",
    light: "bg-cream text-ink hover:bg-white",
    secondary: "bg-transparent text-ink ring-1 ring-ink/18 ring-inset hover:bg-sheet",
  };
  const chip = {
    primary: "bg-cream/16 text-cream",
    light: "bg-indigo text-cream",
    secondary: "bg-ink/6 text-ink",
  };
  const content: ReactNode = (
    <>
      <RollLabel>{children}</RollLabel>
      <span
        className={cn(
          "grid place-items-center rounded-full transition-transform duration-300 ease-(--ease-expo) group-hover:scale-105",
          size === "lg" ? "size-9" : "size-7",
          chip[variant],
        )}
      >
        <AnimatedIcon
          icon={variant === "secondary" && external ? ArrowDownIcon : ArrowUpRightIcon}
          motion={variant === "secondary" && external ? "drop" : "exit"}
          size={size === "lg" ? 17 : 15}
          weight="bold"
        />
      </span>
    </>
  );
  const classes = cn(
    "group inline-flex shrink-0 items-center gap-3 rounded-full font-medium whitespace-nowrap transition-[background-color,transform] duration-300 ease-(--ease-expo) select-none active:scale-[0.97]",
    "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-indigo",
    size === "lg" ? "h-12 pr-1.5 pl-6 text-base" : "h-10 pr-1.5 pl-4.5 text-base",
    tones[variant],
    className,
  );
  return external ? (
    <a href={href} className={classes}>
      {content}
    </a>
  ) : (
    <Link href={href} className={classes}>
      {content}
    </Link>
  );
}

/** A label that rolls up to an identical copy on hover (the copy is hidden from screen readers). */
export function RollLabel({ children, className }: { children: string; className?: string }) {
  return (
    <span className={cn("relative block overflow-hidden", className)}>
      <span className="block transition-transform duration-500 ease-(--ease-expo) group-hover:-translate-y-full motion-reduce:group-hover:translate-y-0">
        {children}
      </span>
      <span
        aria-hidden
        className="absolute inset-0 block translate-y-full transition-transform duration-500 ease-(--ease-expo) group-hover:translate-y-0 motion-reduce:hidden"
      >
        {children}
      </span>
    </span>
  );
}
