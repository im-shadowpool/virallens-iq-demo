"use client";

import { useGSAP } from "@gsap/react";
import { FilePdfIcon, SealCheckIcon, SparkleIcon } from "@phosphor-icons/react";
import gsap from "gsap";
import { useRef } from "react";
import { cn } from "@/lib/utils";

gsap.registerPlugin(useGSAP);

const ANSWER_PARTS = [
  { text: "A late fee of ", strong: false },
  { text: "$50 per day", strong: true },
  { text: " applies after the fifth business day", strong: false },
  { cite: 1 },
  { text: ", capped at ", strong: false },
  { text: "$500 a month", strong: true },
  { cite: 2 },
  { text: ".", strong: false },
] as const;

/**
 * A working miniature of the product: question, streamed answer, citation chips, and the
 * highlighted source passage. Motion tells the core story (ask, answer, verify) and loops.
 * Reduced motion: shows the finished state, still.
 */
export function AnswerPreview({ className }: { className?: string }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const q = gsap.utils.selector(root);
        const words = q("[data-word]");
        const tl = gsap.timeline({ repeat: -1, repeatDelay: 2.4, defaults: { ease: "expo.out" } });
        tl.set(
          [
            q("[data-q]"),
            q("[data-status]"),
            words,
            q("[data-cite]"),
            q("[data-source]"),
            q("[data-mark]"),
            q("[data-verified]"),
          ],
          {
            clearProps: "all",
          },
        )
          .from(q("[data-q]"), { y: 14, autoAlpha: 0, duration: 0.6 })
          .to(q("[data-status]"), { autoAlpha: 1, duration: 0.3 }, "+=0.2")
          .to(q("[data-status]"), { autoAlpha: 0, duration: 0.3 }, "+=0.9")
          .from(words, { autoAlpha: 0, y: 4, duration: 0.25, stagger: 0.045 }, "<")
          .from(
            q("[data-cite]"),
            { scale: 0.4, autoAlpha: 0, duration: 0.45, ease: "back.out(2)", stagger: 0.25 },
            "-=0.6",
          )
          .from(q("[data-source]"), { y: 24, autoAlpha: 0, duration: 0.7 }, "+=0.2")
          .from(
            q("[data-mark]"),
            { backgroundSize: "0% 100%", duration: 0.9, ease: "power2.inOut" },
            "-=0.2",
          )
          .from(q("[data-verified]"), { autoAlpha: 0, x: -6, duration: 0.4 }, "-=0.3");
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  let wordIndex = 0;
  return (
    <div
      ref={root}
      className={cn("relative w-full max-w-[440px] select-none", className)}
      aria-hidden
    >
      <div className="rounded-2xl border bg-card/95 p-5 shadow-[var(--shadow-lift)] backdrop-blur">
        <div
          data-q
          className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-primary-foreground"
        >
          What's the late fee if rent is paid on the 9th?
        </div>

        <div className="mt-4 flex gap-3">
          <div className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
            <SparkleIcon size={16} weight="fill" />
          </div>
          <div className="relative min-h-[96px] flex-1">
            <p
              data-status
              className="invisible absolute inset-x-0 top-0 text-sm text-subtle-foreground opacity-0"
            >
              Searching 3 documents…
            </p>
            <p className="leading-relaxed">
              {ANSWER_PARTS.map((part, i) => {
                if ("cite" in part) {
                  return (
                    <sup
                      // biome-ignore lint/suspicious/noArrayIndexKey: static content
                      key={i}
                      data-cite
                      className="mx-0.5 inline-grid size-5 place-items-center rounded-md bg-primary-soft font-mono text-xs font-semibold text-primary"
                    >
                      {part.cite}
                    </sup>
                  );
                }
                return part.text.split(/(\s+)/).map((w, j) =>
                  w.trim() ? (
                    <span
                      // biome-ignore lint/suspicious/noArrayIndexKey: static content
                      key={`${i}-${j}`}
                      data-word={wordIndex++}
                      className={cn("inline-block", part.strong && "font-semibold")}
                    >
                      {w}
                    </span>
                  ) : (
                    w
                  ),
                );
              })}
            </p>
          </div>
        </div>

        <div data-source className="mt-5 rounded-xl border bg-muted/60 p-4">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2 font-medium">
              <FilePdfIcon size={18} weight="duotone" className="text-primary" />
              Lease_2026_v2.pdf
            </span>
            <span className="font-mono text-xs text-subtle-foreground">p. 14 · v2</span>
          </div>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
            4.2 Late payment. Rent received after the fifth business day incurs{" "}
            <mark
              data-mark
              className="rounded bg-[linear-gradient(var(--highlight),var(--highlight))] bg-no-repeat px-0.5 text-highlight-foreground [background-size:100%_100%]"
            >
              a fee of $50 for each day
            </mark>{" "}
            it remains unpaid.
          </p>
          <p
            data-verified
            className="mt-3 flex items-center gap-1.5 text-sm font-medium text-success"
          >
            <SealCheckIcon size={16} weight="fill" />
            Quote matches the source word for word
          </p>
        </div>
      </div>
    </div>
  );
}
