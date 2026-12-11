"use client";

import { ArrowUpIcon, MicrophoneIcon, StopIcon } from "@phosphor-icons/react";
import { QUESTION_MAX } from "@viq/shared";
import {
  forwardRef,
  type ReactNode,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useSpeech } from "@/hooks/use-speech";
import { cn } from "@/lib/utils";

export type ComposerHandle = { setText: (t: string) => void; focus: () => void };

/**
 * The question box: text on top, a toolbar inside the same card below it (what to search on the
 * left, voice and send on the right). Enter sends, Shift+Enter adds a line.
 */
export const Composer = forwardRef<
  ComposerHandle,
  {
    disabled: boolean;
    onSubmit: (q: string) => void;
    placeholder?: string;
    /** Left side of the toolbar, e.g. the document scope. */
    tools?: ReactNode;
    /** Right side, before the mic: answer mode and language. */
    options?: ReactNode;
    autoFocus?: boolean;
  }
>(function Composer({ disabled, onSubmit, placeholder, tools, options, autoFocus }, ref) {
  const [text, setText] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);
  const before = useRef("");
  const speech = useSpeech((final, interim) => {
    const spoken = `${final}${interim}`.trim();
    const base = before.current;
    setText(base && spoken ? `${base} ${spoken}` : base || spoken);
  });

  useImperativeHandle(ref, () => ({
    setText: (t) => {
      setText(t);
      requestAnimationFrame(() => area.current?.focus());
    },
    focus: () => area.current?.focus(),
  }));

  useEffect(() => {
    if (autoFocus) area.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    if (speech.error) {
      toast.error(speech.error);
      speech.clearError();
    }
  }, [speech]);

  const send = () => {
    const q = text.trim();
    if (!q || disabled || q.length > QUESTION_MAX) return;
    if (speech.listening) speech.stop();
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
      className={cn(
        "rounded-[22px] border bg-card shadow-[var(--shadow-soft)] transition-[border-color,box-shadow] focus-within:border-primary/40 focus-within:shadow-[0_0_0_4px_color-mix(in_oklch,var(--ring)_14%,transparent)]",
        speech.listening && "border-primary/50",
      )}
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
        placeholder={speech.listening ? "Listening…" : (placeholder ?? "Ask about your documents")}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            send();
          }
        }}
        className="field-sizing-content block max-h-52 min-h-[3.25rem] w-full resize-none bg-transparent px-4 pt-4 pb-1 text-base outline-none placeholder:text-subtle-foreground"
      />
      <div className="flex items-center gap-1 px-2.5 pb-2.5 sm:gap-2">
        <div className="min-w-0 flex-1">{tools}</div>
        {options}
        {near ? (
          <span
            className={cn(
              "text-sm tabular-nums",
              text.length > QUESTION_MAX ? "text-destructive" : "text-muted-foreground",
            )}
          >
            {text.length}/{QUESTION_MAX}
          </span>
        ) : null}
        {speech.supported ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-pressed={speech.listening}
                aria-label={speech.listening ? "Stop voice input" : "Speak your question"}
                disabled={disabled}
                onClick={() => {
                  if (speech.listening) speech.stop();
                  else {
                    before.current = text.trim();
                    speech.start();
                  }
                }}
                className={cn(
                  "relative rounded-full text-muted-foreground",
                  speech.listening && "bg-destructive/10 text-destructive hover:bg-destructive/15",
                )}
              >
                {speech.listening ? (
                  <>
                    <span className="absolute inset-0 animate-ping rounded-full bg-destructive/20 motion-reduce:hidden" />
                    <StopIcon weight="fill" />
                  </>
                ) : (
                  <MicrophoneIcon />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              {speech.listening ? "Stop" : "Speak (uses your browser's speech recognition)"}
            </TooltipContent>
          </Tooltip>
        ) : null}
        <Button
          type="submit"
          size="icon"
          disabled={disabled || !text.trim() || text.length > QUESTION_MAX}
          aria-label="Send question"
          className="rounded-full"
        >
          <ArrowUpIcon weight="bold" />
        </Button>
      </div>
    </form>
  );
});
