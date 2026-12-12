import { gsap, ScrollTrigger } from "@/lib/motion";

type Options = {
  /** Where the first card sticks, in px from the top of the viewport. Re-read on every resize. */
  top: () => number;
  /** How much lower each following card sticks, so the edges of the ones beneath stay visible. */
  step: number;
  /** What a covered card shrinks to and how far it dims (see [data-card-face] in site.css). */
  scale: number;
  dim: number;
  /** Called whenever stacking turns on or off, before ScrollTrigger measures again. */
  onChange?: (stacked: boolean) => void;
};

/**
 * Sticky card stack for a list whose items are `[data-card]` with a `[data-card-face]` inside.
 * Stacking turns on only when every card fits on screen below its pin; otherwise the cards stay a
 * plain list (short windows, big text). While stacked, each covered card shrinks and dims as the
 * next one arrives. Call inside a gsap.matchMedia() handler and return the cleanup it gives back.
 */
export function cardStack(list: HTMLElement, options: Options): () => void {
  const cards = Array.from(list.querySelectorAll<HTMLElement>(":scope > [data-card]"));
  let tweens: gsap.core.Tween[] = [];
  let stacked: boolean | null = null;
  let disposed = false;

  const kill = () => {
    for (const t of tweens) {
      t.scrollTrigger?.kill();
      t.kill();
    }
    tweens = [];
  };

  const fits = () => {
    const top = options.top();
    list.style.setProperty("--pin-top", `${top}px`);
    list.style.setProperty("--pin-step", `${options.step}px`);
    return cards.every(
      (card, i) => card.offsetHeight <= window.innerHeight - (top + i * options.step) - 12,
    );
  };

  const apply = () => {
    if (disposed) return;
    const next = fits();
    if (next === stacked) return;
    stacked = next;
    kill();
    gsap.set(list.querySelectorAll("[data-card-face]"), { clearProps: "transform,--dim" });
    list.toggleAttribute("data-stacking", next);
    options.onChange?.(next);
    if (next) {
      tweens = cards.slice(0, -1).map((card, i) =>
        gsap.to(card.querySelector("[data-card-face]"), {
          scale: options.scale,
          "--dim": options.dim,
          ease: "none",
          scrollTrigger: {
            trigger: cards[i + 1],
            start: "top bottom",
            end: () => `top ${options.top() + (i + 1) * options.step}px`,
            scrub: true,
            invalidateOnRefresh: true,
          },
        }),
      );
    }
    ScrollTrigger.refresh();
  };

  apply();
  // Fonts change card heights once they load; measure again then.
  document.fonts?.ready.then(apply);
  let timer = 0;
  const onResize = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(apply, 200);
  };
  window.addEventListener("resize", onResize);

  return () => {
    disposed = true;
    window.removeEventListener("resize", onResize);
    window.clearTimeout(timer);
    kill();
    if (stacked) options.onChange?.(false);
    list.removeAttribute("data-stacking");
    list.style.removeProperty("--pin-top");
    list.style.removeProperty("--pin-step");
  };
}
