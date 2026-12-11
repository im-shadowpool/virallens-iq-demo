"use client";

import { FileTextIcon, MagnifyingGlassIcon } from "@phosphor-icons/react/ssr";
import { useRef } from "react";
import { AnimatedIcon } from "@/components/site/animated-icon";
import { InkLines, Sheet, Stamp } from "@/components/site/paper";
import { gsap, MQ, useGSAP } from "@/lib/motion";
import { UNANSWERABLE } from "./samples";

const EVAL = [
  ["Answerable questions answered correctly", "10 / 10 in five runs, 9 / 10 in one"],
  ["Unanswerable questions correctly declined", "5 / 5 in every run"],
  ["Wrong answers", "0 in every run"],
  ["Quotes found word for word", "100% in every run"],
];

const CLOSEST = [
  { doc: "harbor-lease-v2.pdf", heading: "9. Ending the Lease" },
  { doc: "harbor-lease-v2.pdf", heading: "4. Late Payment" },
];

/**
 * The refusal, shown as a feature: a question the lease can't answer, the stamp the product really
 * gives it, and the closest passages so you can look yourself. The stamp lands as you scroll.
 */
export function Abstain() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: "[data-abstain-sheet]",
            start: "top 78%",
            end: "top 30%",
            scrub: 0.6,
          },
        });
        tl.from("[data-ask]", { y: 30, opacity: 0, duration: 0.5, ease: "power2.out" })
          .from("[data-stamp]", {
            scale: 2.4,
            rotation: -22,
            opacity: 0,
            duration: 0.6,
            ease: "power4.in",
          })
          .to("[data-abstain-sheet]", { y: 6, duration: 0.08, ease: "power1.out" })
          .to("[data-abstain-sheet]", { y: 0, duration: 0.2, ease: "power2.out" })
          .from("[data-closest]", {
            y: 16,
            opacity: 0,
            stagger: 0.12,
            duration: 0.4,
            ease: "power2.out",
          });
      });
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      aria-labelledby="abstain-title"
      className="relative overflow-x-clip bg-cream py-28 md:py-40"
    >
      <div className="mx-auto grid grid-cols-[minmax(0,1fr)] max-w-[1280px] items-center gap-16 px-5 md:px-10 lg:grid-cols-2 lg:gap-20">
        <figure
          aria-label="Sample: a question the lease can't answer, marked No answer, on purpose, with the closest passages"
          className="relative mx-auto w-full max-w-[540px]"
        >
          <p
            data-ask
            className="ml-auto w-fit max-w-[90%] rounded-[16px] rounded-br-[4px] bg-indigo px-4 py-3 text-cream shadow-[var(--shadow-sheet)]"
          >
            {UNANSWERABLE}
          </p>
          <div data-abstain-sheet className="relative mt-5">
            <Sheet
              className="p-7"
              header={
                <>
                  <span>harbor-lease-v2.pdf</span>
                  <span>p. 2</span>
                </>
              }
            >
              <p className="font-paper font-semibold">9. Ending the Lease</p>
              <p className="mt-1.5 font-paper text-[15px] leading-relaxed text-ink/80">
                Either party may end the lease at the end of the term by giving at least 60 days
                written notice. During a month to month period, the Tenant gives 30 days notice and
                the Landlord gives 60 days notice.
              </p>
              <InkLines className="mt-5" widths={[94, 88, 72, 90, 64]} />
              <div className="mt-6 flex items-start gap-3 rounded-[10px] bg-cream p-3.5">
                <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-cream-deep text-ink-soft">
                  <MagnifyingGlassIcon weight="bold" className="size-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="font-medium">No answer, on purpose</p>
                  <p className="mt-0.5 text-ink-soft">
                    I couldn't find an answer to this in your documents. The closest passages are
                    below in case the answer is phrased differently there.
                  </p>
                </div>
              </div>
            </Sheet>
            <Stamp
              data-stamp
              tone="coral"
              className="absolute top-[41%] right-[7%] rotate-[-7deg] bg-sheet/70 px-4 py-2 text-base"
            >
              No answer, on purpose
            </Stamp>
          </div>
          <ul className="mt-4 flex flex-col gap-2">
            {CLOSEST.map((c) => (
              <li
                key={c.heading}
                data-closest
                className="group flex items-center gap-3 rounded-[12px] bg-sheet px-4 py-3 text-ink ring-1 ring-ink/8 transition-[transform,box-shadow] duration-300 ease-(--ease-expo) hover:-translate-y-0.5 hover:shadow-[var(--shadow-sheet)]"
              >
                <AnimatedIcon
                  icon={FileTextIcon}
                  motion="tilt"
                  size={18}
                  className="text-ink-soft"
                />
                <span className="min-w-0 flex-1 truncate">
                  <span className="font-medium">{c.doc}</span>
                  <span className="text-ink-soft"> · {c.heading}</span>
                </span>
                <span className="font-mono text-sm text-ink-soft">Closest passage</span>
              </li>
            ))}
          </ul>
        </figure>

        <div>
          <h2
            id="abstain-title"
            className="max-w-[14ch] font-display text-[clamp(2.5rem,4.6vw,4.4rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-ink"
          >
            When it isn't there, it says so.
          </h2>
          <p className="mt-6 max-w-[48ch] text-lg leading-relaxed text-ink-soft">
            The lease mentions fees and notice, but never a fee for leaving early. A chatbot would
            fill the gap with what's usual. ViralLens IQ declines and shows you the closest
            passages, so you can check for yourself.
          </p>

          <div className="mt-12 rounded-[16px] bg-sheet p-6 shadow-[var(--shadow-sheet)] ring-1 ring-ink/8">
            <p className="flex flex-wrap items-baseline justify-between gap-2 border-b border-ink/10 pb-3">
              <span className="font-medium">Our eval, six runs</span>
              <span className="font-mono text-sm text-ink-soft">15 questions each</span>
            </p>
            <dl>
              {EVAL.map(([k, v]) => (
                <div
                  key={k}
                  className="grid grid-cols-[minmax(0,1fr)] gap-1 border-b border-ink/8 py-3 last:border-0 sm:grid-cols-[1fr_auto] sm:gap-6"
                >
                  <dt className="text-ink-soft">{k}</dt>
                  <dd className="font-medium text-ink sm:text-right">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-sm text-ink-soft">
              Fifteen cases is a smoke test, not a benchmark. Every question and answer is in the
              repo.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
