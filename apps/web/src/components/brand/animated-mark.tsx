"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef } from "react";
import { motion } from "@/lib/motion";
import { LogoMark, type LogoVariant } from "./logo-mark";

gsap.registerPlugin(useGSAP);

/**
 * The mark drawing itself: the lens ring traces, the handle follows, then the cited line
 * (or dot / check) lands. It tells the product story in one second: look closer, find the source.
 * Reduced motion: renders the finished mark with no animation.
 */
export function AnimatedMark({
  variant = "page",
  className,
}: {
  variant?: LogoVariant;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const q = gsap.utils.selector(ref);
        const tl = gsap.timeline({ defaults: { ease: motion.ease.out } });
        tl.fromTo(
          q("[data-part=ring]"),
          { strokeDasharray: 1, strokeDashoffset: 1, rotate: -90, transformOrigin: "50% 50%" },
          { strokeDashoffset: 0, rotate: 0, duration: motion.duration.draw },
        )
          .fromTo(
            q("[data-part=handle]"),
            { strokeDasharray: 1, strokeDashoffset: 1 },
            { strokeDashoffset: 0, duration: motion.duration.slow },
            "-=0.45",
          )
          .from(
            q("[data-part=line], [data-part=line-hl]"),
            { scaleX: 0, transformOrigin: "0% 50%", stagger: 0.08, duration: motion.duration.slow },
            "-=0.35",
          )
          .from(
            q("[data-part=dot]"),
            { scale: 0, transformOrigin: "50% 50%", ease: motion.ease.spring, duration: 0.5 },
            "<",
          )
          .fromTo(
            q("[data-part=check]"),
            { strokeDasharray: 1, strokeDashoffset: 1 },
            { strokeDashoffset: 0, duration: motion.duration.slow },
            "<",
          );
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <span ref={ref} className="inline-flex">
      <LogoMark variant={variant} className={className} />
    </span>
  );
}
