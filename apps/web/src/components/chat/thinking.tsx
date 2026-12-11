import { CheckIcon } from "@phosphor-icons/react";
import { CHAT_STAGES, type ChatStage } from "@viq/shared";
import { cn } from "@/lib/utils";

const LABEL: Record<ChatStage, string> = {
  understanding: "Understanding the question",
  searching: "Searching your documents",
  ranking: "Ranking the passages",
  writing: "Writing a cited answer",
  checking: "Checking every quote",
};

/** Live progress while an answer is produced. Each step is real work on the server. */
export function Thinking({ stage }: { stage: ChatStage | null }) {
  const at = stage ? CHAT_STAGES.indexOf(stage) : -1;
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-2xl border bg-card p-4 animate-in fade-in-0"
    >
      <ol className="space-y-2.5">
        {CHAT_STAGES.map((s, i) => {
          const done = i < at;
          const current = i === at || (at === -1 && i === 0);
          return (
            <li
              key={s}
              className={cn(
                "flex items-center gap-3 transition-opacity duration-300",
                !done && !current && "opacity-40",
              )}
            >
              <span
                className={cn(
                  "relative grid size-6 place-items-center rounded-full border",
                  done && "border-primary bg-primary text-primary-foreground",
                  current && "border-primary",
                )}
              >
                {done ? <CheckIcon weight="bold" className="size-3.5" /> : null}
                {current ? (
                  <>
                    <span className="size-2 rounded-full bg-primary" />
                    <span className="absolute inset-0 animate-ping rounded-full border border-primary/60 motion-reduce:hidden" />
                  </>
                ) : null}
              </span>
              <span className={cn(current ? "font-medium" : "text-muted-foreground")}>
                {LABEL[s]}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
