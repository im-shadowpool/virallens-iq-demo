import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

/**
 * One motion module for the homepage and auth pages. Every animated component imports GSAP from
 * here, so plugins are registered once and the eases and media queries stay shared.
 */
gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText, DrawSVGPlugin, CustomEase);

if (typeof window !== "undefined") {
  // No refresh jumps when the mobile browser toolbar shows or hides.
  ScrollTrigger.config({ ignoreMobileResize: true });
}

// A sheet of paper landing: quick start, long soft settle.
CustomEase.create("paper", "M0,0 C0.18,0.82 0.28,1 1,1");

/** Media queries for gsap.matchMedia(). Animations only exist inside `motion`. */
export const MQ = {
  motion: "(prefers-reduced-motion: no-preference)",
  reduce: "(prefers-reduced-motion: reduce)",
  /** Pins and the horizontal track: large screens that are tall enough to hold a scene. */
  stage: "(min-width: 1024px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)",
  finePointer: "(hover: hover) and (pointer: fine)",
} as const;

/** Shared motion vocabulary so every animation feels like the same product. */
export const motion = {
  ease: {
    out: "expo.out",
    inOut: "power3.inOut",
    paper: "paper",
  },
  duration: {
    fast: 0.18,
    base: 0.32,
    slow: 0.6,
    draw: 1.1,
  },
  stagger: 0.06,
} as const;

export { DrawSVGPlugin, gsap, ScrollTrigger, SplitText, useGSAP };
