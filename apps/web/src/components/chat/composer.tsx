"use client";

import { ArrowUpIcon } from "@phosphor-icons/react";
import { QUESTION_MAX } from "@viq/shared";
import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ComposerHandle = { setText: (t: string) => void; focus: () => void };

export const Composer = forwardRef<
  ComposerHandle,
  { disabled: boolean; onSubmit: (q: string) => void; placeholder?: string; initial?: string }
>(function Composer({ disabled, onSubmit, placeholder, initial = "" }, ref) {
  const [text, setText] = useState(initial);
  const area = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(ref, () => ({
    setText: (t) => {
      setText(t);
      requestAnimationFrame(() => area.current?.focus());
    },
    focus: () => area.current?.focus(),
  }));

  const send = () => {
    const q = text.trim();
    if (!q || disabled || q.length > QUESTION_MAX) return;
    onSubmit(q);
    setText("");
  };
  const near = text.length > QUESTION_MAX - 200;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
      className="relative rounded-2xl border bg-card shadow-[var(--shadow-soft)] transition-colors focus-within:border-primary/50 focus-within:ring-3 focus-within:ring-ring/20"
    >
      <label htmlFor="question" className="sr-only">
        Your question
      </label>
      <textarea
        id="question"
        ref={area}
        value={text}
        rows={1}
        maxLength={QUESTION_MAX + 100}
        placeholder={placeholder ?? "Ask a question about your documents"}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            send();
          }
        }}
        className="field-sizing-content block max-h-48 min-h-14 w-full resize-none bg-transparent py-4 pr-16 pl-4 text-base outline-none placeholder:text-subtle-foreground"
      />
      <div className="absolute right-2.5 bottom-2.5 flex items-center gap-2">
        {near ? (
          <span
            className={cn(
              "text-xs",
              text.length > QUESTION_MAX ? "text-destructive" : "text-muted-foreground",
            )}
          >
            {text.length}/{QUESTION_MAX}
          </span>
        ) : null}
        <Button
          type="submit"
          size="icon"
          disabled={disabled || !text.trim() || text.length > QUESTION_MAX}
          aria-label="Send question"
        >
          <ArrowUpIcon weight="bold" />
        </Button>
      </div>
    </form>
  );
});
