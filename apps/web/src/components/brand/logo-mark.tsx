import { cn } from "@/lib/utils";

export type LogoVariant = "lens" | "page" | "check";

type Props = {
  variant?: LogoVariant;
  className?: string;
  title?: string;
};

/**
 * The ViralLens IQ mark: a Q drawn as a lens. Three candidates (pick one in Phase 1):
 * - lens:  ring + handle, with a citation dot where light catches the glass
 * - page:  the lens over three lines of text; the highlighted line is the cited one
 * - check: the lens framing a check mark ("answers you can verify")
 * Paths carry data-part attributes so the animated version can draw them in.
 */
export function LogoMark({ variant = "page", className, title = "ViralLens IQ" }: Props) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      role="img"
      aria-label={title}
      className={cn("size-8 shrink-0", className)}
    >
      <circle
        data-part="ring"
        cx="14"
        cy="14"
        r="9.5"
        stroke="currentColor"
        strokeWidth="2.75"
        pathLength={1}
      />
      <path
        data-part="handle"
        d="M21 21 27.25 27.25"
        stroke="currentColor"
        strokeWidth="3.25"
        strokeLinecap="round"
        pathLength={1}
      />
      {variant === "lens" && (
        <circle data-part="dot" cx="10.6" cy="10.6" r="2.3" fill="var(--accent)" />
      )}
      {variant === "page" && (
        <g strokeLinecap="round" strokeWidth="2">
          <path data-part="line" d="M9.5 10.5h9" stroke="currentColor" opacity="0.45" />
          <path data-part="line-hl" d="M9.5 14h9" stroke="var(--accent)" strokeWidth="2.6" />
          <path data-part="line" d="M9.5 17.5h5.5" stroke="currentColor" opacity="0.45" />
        </g>
      )}
      {variant === "check" && (
        <path
          data-part="check"
          d="m9.75 14.25 2.9 2.9 5.6-6"
          stroke="var(--accent)"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
        />
      )}
    </svg>
  );
}

/** Mark + wordmark. The wordmark is live text, so it stays crisp and selectable. */
export function Logo({
  variant = "page",
  className,
}: {
  variant?: LogoVariant;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 text-ink", className)}>
      <LogoMark variant={variant} className="size-7" title="" />
      <span className="text-[1.0625rem] font-semibold tracking-[-0.02em]">
        ViralLens <span className="text-accent">IQ</span>
      </span>
    </span>
  );
}
