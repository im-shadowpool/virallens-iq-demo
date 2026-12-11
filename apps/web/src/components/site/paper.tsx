import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

/*
 * The paper kit: sheets, highlighter marks, citation chips, stamps and greeked lines. Everything is
 * HTML and CSS (no images), so it stays sharp at any size and every word in it is real text.
 * Sample content is the repo's own fictional sample lease and handbook (see /samples).
 */

/** A page: grain, a crisp edge, an ink-tinted shadow, optional running header and page number. */
export function Sheet({
  children,
  className,
  header,
  folio,
  style,
  dogEar = false,
  ...rest
}: {
  children?: ReactNode;
  className?: string;
  header?: ReactNode;
  folio?: ReactNode;
  style?: CSSProperties;
  dogEar?: boolean;
} & Omit<React.ComponentProps<"div">, "children" | "className" | "style">) {
  return (
    <div
      className={cn("paper relative flex flex-col p-6 text-ink", className)}
      style={
        dogEar
          ? {
              clipPath: "polygon(0 0, calc(100% - 26px) 0, 100% 26px, 100% 100%, 0 100%)",
              ...style,
            }
          : style
      }
      {...rest}
    >
      {dogEar ? (
        <span
          aria-hidden
          className="absolute top-0 right-0 size-[26px] bg-[linear-gradient(225deg,transparent_50%,#efe4d0_50%)] shadow-[-2px_2px_4px_rgb(20_17_42/0.08)]"
        />
      ) : null}
      {header ? (
        <p className="mb-4 flex items-center justify-between gap-3 border-b border-ink/10 pb-2 font-mono text-sm text-ink-soft">
          {header}
        </p>
      ) : null}
      <div className="flex-1">{children}</div>
      {folio ? (
        <p className="mt-4 text-center font-mono text-sm text-ink-soft tabular-nums">{folio}</p>
      ) : null}
    </div>
  );
}

/** Highlighter over a cited passage. The only place the marker colour appears. */
export function Marker({
  children,
  className,
  ...rest
}: { children: ReactNode; className?: string } & React.ComponentProps<"mark">) {
  return (
    <mark className={cn("marker bg-transparent", className)} {...rest}>
      {children}
    </mark>
  );
}

/** A numbered citation chip, as the app shows it. */
export function Cite({ n, className }: { n: number | string; className?: string }) {
  return (
    <span
      className={cn(
        "mx-0.5 inline-grid h-[1.35em] min-w-[1.35em] place-items-center rounded-[5px] bg-indigo px-1 align-[0.12em] font-mono text-sm leading-none font-medium text-cream tabular-nums",
        className,
      )}
    >
      {n}
      <span className="sr-only"> (citation {n})</span>
    </span>
  );
}

/** A rubber stamp. Used for verdicts the product really gives: "Not in your documents" and so on. */
export function Stamp({
  children,
  tone = "indigo",
  className,
  ...rest
}: {
  children: ReactNode;
  tone?: "indigo" | "coral" | "ink";
  className?: string;
} & Omit<React.ComponentProps<"span">, "children" | "className">) {
  const tones = {
    indigo: "border-indigo text-indigo",
    coral: "border-[#c2401f] text-[#b23a1c]",
    ink: "border-ink text-ink",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-[6px] border-[3px] border-double px-3 py-1.5 font-mono text-sm font-semibold tracking-[0.08em] uppercase",
        tones[tone],
        className,
      )}
      {...rest}
    >
      {children}
    </span>
  );
}

/** Lines of a page you are not meant to read. */
export function InkLines({
  widths,
  className,
  lineClassName,
}: {
  widths: readonly number[];
  className?: string;
  lineClassName?: string;
}) {
  return (
    <span aria-hidden className={cn("flex flex-col gap-2.5", className)}>
      {widths.map((w, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: static decorative lines
          key={i}
          className={cn("ink-line", lineClassName)}
          style={{ width: `${w}%` }}
        />
      ))}
    </span>
  );
}

/** File type tab, like the corner label of a printed page. */
export function FileTag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[5px] border border-ink/15 bg-sheet px-1.5 font-mono text-sm leading-6 text-ink-soft",
        className,
      )}
    >
      {children}
    </span>
  );
}
