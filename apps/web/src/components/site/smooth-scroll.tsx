"use client";

import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { type ReactNode, useEffect } from "react";
import { gsap, ScrollTrigger } from "@/lib/motion";

/**
 * Lenis smooth scrolling for the homepage, driven by GSAP's ticker so Lenis and ScrollTrigger share
 * one frame loop (no double smoothing, no drift between scroll and scrubbed scenes). Lenis honours
 * prefers-reduced-motion itself: scrolling then tracks the input 1:1. Touch scrolling stays native.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  useEffect(() => {
    const lenis = new Lenis({
      autoRaf: false,
      lerp: 0.12,
      anchors: { offset: -16 },
      respectReducedMotion: true,
    });
    const onScroll = () => ScrollTrigger.update();
    lenis.on("scroll", onScroll);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    // Pins and scrubbed scenes are measured again once fonts have their final metrics.
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    return () => {
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
    };
  }, []);

  return children;
}
