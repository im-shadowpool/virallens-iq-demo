"use client";

import { useRef } from "react";
import { Cite } from "@/components/site/paper";
import { gsap, MQ, SplitText, useGSAP } from "@/lib/motion";

/**
 * The thesis, read at the pace you scroll: words ink in one by one, and the phrase that matters is
 * highlighted (flat white on the indigo band) and cited like any other claim the product makes. Phones and reduced motion get the
 * finished sentence.
 */
export function Manifesto() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.stage, () => {
        const text = root.current?.querySelector<HTMLElement>("[data-words]");
        if (!text) return;
        const split = SplitText.create(text, { type: "words", aria: "auto" });
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: root.current,
            start: "top 70%",
            end: "bottom bottom",
            scrub: true,
          },
        });
        tl.fromTo(split.words, { opacity: 0.2 }, { opacity: 1, stagger: 0.1, duration: 0.4 })
          .fromTo(
            "[data-mark]",
            // The ink darkens as the highlighter passes, so the words stay readable on indigo.
            { "--mark": "0%", color: "#fff9ee" },
            { "--mark": "100%", color: "#14112a", duration: 1.2 },
          )
          .from("[data-cite]", { scale: 0, opacity: 0, duration: 0.5, ease: "expo.out" }, "<0.7")
          .to({}, { duration: 1.4 });
        return () => split.revert();
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className="relative stage:h-[200svh]">
      <div className="top-0 flex items-center px-6 py-28 md:px-14 stage:sticky stage:h-[100svh] stage:py-0">
        <p
          data-words
          className="mx-auto max-w-[1080px] font-display text-[clamp(2rem,4.3vw,4.1rem)] leading-[1.12] font-medium tracking-[-0.03em] text-cream"
        >
          A wrong answer is worse than no answer. So every sentence ViralLens IQ writes points to{" "}
          <mark data-mark className="marker-white bg-transparent text-ink">
            the passage it came from
          </mark>
          <span data-cite className="inline-block">
            <Cite n={1} className="ml-1.5 bg-cream text-[max(14px,0.4em)] text-indigo" />
          </span>
          , and when your documents don't say, it tells you so instead of guessing.
        </p>
      </div>
    </div>
  );
}
