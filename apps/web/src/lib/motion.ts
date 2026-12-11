/** Shared motion vocabulary so every animation in the app feels like the same product. */
export const motion = {
  ease: {
    out: "expo.out",
    inOut: "power3.inOut",
    spring: "back.out(1.6)",
  },
  duration: {
    fast: 0.18,
    base: 0.32,
    slow: 0.6,
    draw: 1.1,
  },
  stagger: 0.06,
} as const;
