import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * The mark: a lens (the Q of IQ, its tail is the handle) held over a page, magnifying one
 * highlighted line. That is the product in one picture: find the exact passage, show it.
 * Colours come from CSS variables with the dashboard's values as fallbacks, so the homepage and
 * auth pages (`.site`) can draw it in ViralLens indigo with a coral marker.
 */
export function LogoMark({ className, title }: { className?: string; title?: string }) {
  const id = useId();
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn("size-8 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <defs>
        <linearGradient
          id={`${id}-tile`}
          x1="4"
          y1="2"
          x2="28"
          y2="30"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" style={{ stopColor: "var(--logo-from, #5B82F5)" }} />
          <stop offset="1" style={{ stopColor: "var(--logo-to, #2343C9)" }} />
        </linearGradient>
        <radialGradient id={`${id}-glass`} cx="12" cy="11" r="9" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.06" />
        </radialGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${id}-tile)`} />
      <rect
        x="0.5"
        y="0.5"
        width="31"
        height="31"
        rx="8.5"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.18"
      />
      <circle cx="14" cy="14" r="7.6" fill={`url(#${id}-glass)`} />
      <rect x="9.6" y="10.6" width="6.4" height="1.9" rx="0.95" fill="#FFFFFF" fillOpacity="0.6" />
      <rect
        x="9.6"
        y="14.3"
        width="8.8"
        height="2.6"
        rx="1.3"
        style={{ fill: "var(--logo-mark, #F6E27A)" }}
      />
      <circle cx="14" cy="14" r="7.6" fill="none" stroke="#FFFFFF" strokeWidth="2.4" />
      <path d="M19.6 19.6 L24.6 24.6" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className, markClassName }: { className?: string; markClassName?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 text-foreground", className)}>
      <LogoMark className={markClassName} />
      <span className="text-[17px] font-semibold tracking-[-0.02em]">
        ViralLens{" "}
        <span className="rounded-md bg-primary-soft px-1.5 py-0.5 text-[15px] font-bold tracking-normal text-primary">
          IQ
        </span>
      </span>
    </span>
  );
}
