"use client";

import { useGSAP } from "@gsap/react";
import { ProhibitIcon, SealCheckIcon } from "@phosphor-icons/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef } from "react";
import { SectionHeading } from "./section-heading";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const THRESHOLD = 45;

const ROWS = [
  {
    q: "How much notice do I need to give?",
    strength: 86,
    verdict: "Answered with 2 sources",
    detail: "Section 9.1, page 21 and the addendum, page 3.",
    ok: true,
  },
  {
    q: "What is the early termination fee?",
    strength: 18,
    verdict: "Not in your documents",
    detail: "Shows the closest passages instead: notice periods, page 21.",
    ok: false,
  },
];

/** Infographic: evidence strength against the answer threshold, the core trust mechanism. */
export function Trust() {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const q = gsap.utils.selector(root);
        gsap
          .timeline({
            scrollTrigger: { trigger: q("[data-meters]")[0], start: "top 75%", once: true },
            defaults: { ease: "expo.out" },
          })
          .from(q("[data-row]"), { y: 24, autoAlpha: 0, duration: 0.8, stagger: 0.2 })
          .from(
            q("[data-fill]"),
            { scaleX: 0, duration: 1.4, stagger: 0.35, ease: "power3.out" },
            0.3,
          )
          .from(q("[data-verdict]"), { autoAlpha: 0, x: -8, duration: 0.6, stagger: 0.35 }, 1.2);
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="trust" className="scroll-mt-20 py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="relative overflow-hidden rounded-[2rem] border bg-card px-6 py-14 md:px-14 md:py-20">
          <div
            aria-hidden
            className="absolute -top-32 -right-32 size-[480px] rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklch,var(--primary)_16%,transparent),transparent)]"
          />
          <div className="relative grid items-center gap-14 lg:grid-cols-[0.9fr_1.1fr]">
            <SectionHeading
              eyebrow="Wrong answers are worse than none"
              title="When the answer isn't there, it says so."
            >
              Before writing anything, ViralLens IQ measures how strongly your documents support an
              answer. Below the line, it declines and shows you what it did find. After writing,
              every quote is checked against the original text.
            </SectionHeading>

            <div data-meters className="space-y-5">
              {ROWS.map((row) => (
                <div key={row.q} data-row className="rounded-2xl border bg-background p-5">
                  <p className="font-medium">{row.q}</p>
                  <div className="mt-4">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Evidence strength</span>
                      <span className="font-mono">{row.strength}%</span>
                    </div>
                    <div className="relative mt-1.5 h-3 rounded-full bg-muted">
                      <div
                        data-fill
                        className={`h-full origin-left rounded-full ${row.ok ? "bg-[linear-gradient(90deg,var(--primary),var(--chart-2))]" : "bg-muted-foreground/40"}`}
                        style={{ width: `${row.strength}%` }}
                      />
                      <div
                        className="absolute -top-1.5 -bottom-1.5 w-0.5 rounded-full bg-foreground"
                        style={{ left: `${THRESHOLD}%` }}
                        aria-hidden
                      />
                    </div>
                    <p
                      className="mt-1 text-xs text-muted-foreground"
                      style={{ paddingLeft: `calc(${THRESHOLD}% - 2.6rem)` }}
                    >
                      answer line
                    </p>
                  </div>
                  <div data-verdict className="mt-3 flex items-start gap-2.5">
                    {row.ok ? (
                      <SealCheckIcon
                        weight="fill"
                        className="mt-0.5 size-5 shrink-0 text-success"
                      />
                    ) : (
                      <ProhibitIcon weight="bold" className="mt-0.5 size-5 shrink-0 text-warning" />
                    )}
                    <p>
                      <span className="font-semibold">{row.verdict}.</span>{" "}
                      <span className="text-muted-foreground">{row.detail}</span>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
