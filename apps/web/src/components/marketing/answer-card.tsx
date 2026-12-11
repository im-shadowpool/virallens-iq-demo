import { SealCheckIcon } from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";
import { Cite } from "@/components/site/paper";
import { cn } from "@/lib/utils";

/**
 * The answer as the app shows it: the question, a checked answer with numbered citations, and the
 * line that says each quote was found word for word in its source.
 */
export function AnswerCard({
  question,
  children,
  source,
  className,
  ...rest
}: {
  question: string;
  children: ReactNode;
  source: string;
  className?: string;
} & Omit<React.ComponentProps<"div">, "children" | "className">) {
  return (
    <div
      className={cn(
        "rounded-[16px] bg-sheet p-5 text-ink shadow-[var(--shadow-sheet-lift)] ring-1 ring-ink/8",
        className,
      )}
      {...rest}
    >
      <p className="text-ink-soft">{question}</p>
      <p className="mt-2 text-lg leading-snug font-medium tracking-[-0.01em] text-pretty">
        {children}
      </p>
      <p className="mt-4 flex items-center gap-2 border-t border-ink/10 pt-3 text-sm text-ink-soft">
        <SealCheckIcon weight="fill" className="size-5 shrink-0 text-indigo" />
        <span>
          Quote found word for word <span className="text-ink/40">·</span> {source}
        </span>
      </p>
    </div>
  );
}

export { Cite };
