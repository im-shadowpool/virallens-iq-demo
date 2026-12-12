"use client";

import { ArrowUpIcon, CheckIcon, MicrophoneIcon, XIcon } from "@phosphor-icons/react";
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
import { AnimatedIcon } from "@/components/site/animated-icon";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useSpeech } from "@/hooks/use-speech";
import { cn } from "@/lib/utils";

export type ComposerHandle = { setText: (t: string) => void; focus: () => void };

const join = (a: string, b: string) => (a && b ? `${a} ${b}` : a || b);

/**
 * The question box: text on top, a toolbar inside the same card below it (what to search on the
 * left, voice and send on the right). Enter sends, Shift+Enter adds a line.
 *
 * Voice input: words appear in grey while you speak, because the browser may still change them.
 * ✓ keeps them as ordinary text, ✕ throws them away. Sending while listening keeps them.
 */
export const Composer = forwardRef<
  ComposerHandle,
  {
    disabled: boolean;
    /** `from` is where the text sat, so the sent message can rise out of the box. */
    onSubmit: (q: string, from: DOMRect | null) => void;
    placeholder?: string;
    /** Left side of the toolbar, e.g. the document scope. */
    tools?: ReactNode;
    /** Right side, before the mic: answer mode and language. */
    options?: ReactNode;
    autoFocus?: boolean;
  }
>(function Composer({ disabled, onSubmit, placeholder, tools, options, autoFocus }, ref) {
  const [text, setText] = useState("");
  const [spoken, setSpoken] = useState("");
  const spokenRef = useRef("");
  const keep = useRef(true);
  const area = useRef<HTMLTextAreaElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const speech = useSpeech((final, interim) => {
    const heard = `${final}${interim}`.trim();
    spokenRef.current = heard;
    setSpoken(heard);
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

  // When listening ends, the grey words either become text (✓, or the browser stopped on its
  // own) or disappear (✕).
  const wasListening = useRef(false);
  useEffect(() => {
    if (speech.listening) {
      wasListening.current = true;
      return;
    }
    if (!wasListening.current) return;
    wasListening.current = false;
    const heard = spokenRef.current;
    if (keep.current && heard) setText((t) => join(t.trim(), heard));
    keep.current = true;
    spokenRef.current = "";
    setSpoken("");
    area.current?.focus();
  }, [speech.listening]);

  const dictating = speech.listening || spoken.length > 0;
  const full = dictating ? join(text.trim(), spoken) : text;

  const send = () => {
    const q = full.trim();
    if (!q || disabled || q.length > QUESTION_MAX) return;
    if (speech.listening) {
      keep.current = false;
      speech.cancel();
    }
    onSubmit(q, area.current?.getBoundingClientRect() ?? null);
    setText("");
    spokenRef.current = "";
    setSpoken("");
  };
  const near = full.length > QUESTION_MAX - 200;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
      className={cn(
        "rounded-[22px] border bg-card shadow-[var(--shadow-soft)] transition-[border-color,box-shadow] duration-300 focus-within:border-primary/40 focus-within:shadow-[0_0_0_4px_color-mix(in_oklch,var(--ring)_12%,transparent),var(--shadow-soft)]",
        speech.listening && "border-primary/40",
      )}
    >
      <label htmlFor="question" className="sr-only">
        Your question
      </label>
      <div className="relative">
        <textarea
          id="question"
          ref={area}
          value={full}
          rows={1}
          readOnly={dictating}
          maxLength={QUESTION_MAX + 100}
          placeholder={
            speech.listening ? "Listening…" : (placeholder ?? "Ask about your documents")
          }
          onChange={(e) => setText(e.target.value)}
          onScroll={(e) => {
            if (ghost.current) ghost.current.scrollTop = e.currentTarget.scrollTop;
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send();
            }
            if (e.key === "Escape" && speech.listening) {
              keep.current = false;
              speech.cancel();
            }
          }}
          className={cn(
            "scrollbar-thin field-sizing-content block max-h-52 min-h-[3.25rem] w-full resize-none bg-transparent px-4 pt-4 pb-1 text-base outline-none placeholder:text-subtle-foreground",
            dictating && spoken && "text-transparent caret-transparent",
          )}
        />
        {dictating && spoken ? (
          // Same box and type as the textarea, drawn over it: typed text normal, heard text grey.
          <div
            ref={ghost}
            aria-hidden
            className="pointer-events-none absolute inset-0 overflow-hidden px-4 pt-4 pb-1 text-base break-words whitespace-pre-wrap"
          >
            {text.trim() ? <span>{text.trim()} </span> : null}
            <span className="text-subtle-foreground">{spoken}</span>
          </div>
        ) : null}
        <span className="sr-only" aria-live="polite">
          {speech.listening ? "Listening. Press the check button to keep the words." : ""}
        </span>
      </div>
      <div className="flex items-center gap-1 px-2.5 pb-2.5 sm:gap-1.5">
        <div className="min-w-0 flex-1">{tools}</div>
        {options}
        {near ? (
          <span
            className={cn(
              "text-sm tabular-nums",
              full.length > QUESTION_MAX ? "text-destructive" : "text-muted-foreground",
            )}
          >
            {full.length}/{QUESTION_MAX}
          </span>
        ) : null}
        {speech.supported ? (
          speech.listening ? (
            <span className="flex items-center gap-1">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Discard what was heard"
                    onClick={() => {
                      keep.current = false;
                      speech.cancel();
                    }}
                    className="rounded-full text-muted-foreground"
                  >
                    <XIcon />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Discard</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    aria-label="Keep what was heard"
                    onClick={() => speech.stop()}
                    className="rounded-full bg-primary-soft text-primary hover:bg-primary-soft/80"
                  >
                    <CheckIcon weight="bold" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Use this text</TooltipContent>
              </Tooltip>
            </span>
          ) : (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Speak your question"
                  disabled={disabled}
                  onClick={() => {
                    keep.current = true;
                    speech.start();
                  }}
                  className="group rounded-full text-muted-foreground"
                >
                  <AnimatedIcon icon={MicrophoneIcon} motion="pop" size={16} />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Speak (uses your browser's speech recognition)</TooltipContent>
            </Tooltip>
          )
        ) : null}
        <Button
          type="submit"
          size="icon"
          disabled={disabled || !full.trim() || full.length > QUESTION_MAX}
          aria-label="Send question"
          className="group rounded-full transition-transform active:scale-90"
        >
          <AnimatedIcon icon={ArrowUpIcon} motion="lift" size={16} weight="bold" />
        </Button>
      </div>
    </form>
  );
});
