import type { Icon, IconWeight } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

/**
 * Phosphor icons with a hover gesture that says what the icon means: an upload arrow lifts, a
 * lock snaps shut, a trash lid tilts, a seal's check draws in. The trigger is the nearest
 * `.group` (the card or button the icon sits in). Presets live in app/site.css.
 *
 * Phosphor glyphs are one filled path, so moving "a part" means drawing the icon twice and
 * clipping each copy (`split`): the top copy moves, the bottom copy stays.
 */
export type IconMotion =
  | "lift"
  | "drop"
  | "lid"
  | "shackle"
  | "fill"
  | "wiggle"
  | "sweep"
  | "spin"
  | "blink"
  | "tilt"
  | "slide"
  | "pop"
  | "exit"
  | "draw"
  | "scan";

const SPLIT: Partial<Record<IconMotion, string>> = {
  lift: "56%",
  drop: "56%",
  lid: "27%",
  shackle: "30.8%",
};

export function AnimatedIcon({
  icon: Glyph,
  motion,
  size = 20,
  weight = "regular",
  className,
}: {
  icon: Icon;
  motion: IconMotion;
  size?: number;
  weight?: IconWeight;
  className?: string;
}) {
  const split = SPLIT[motion];
  const twin = Boolean(split) || motion === "fill" || motion === "exit";
  return (
    <span
      aria-hidden
      className={cn("ai", className)}
      data-motion={motion}
      data-split={split ? "" : undefined}
      style={split ? ({ "--split": split } as React.CSSProperties) : undefined}
    >
      <Glyph size={size} weight={weight} className="ai-a">
        {motion === "draw" ? (
          <path
            className="ai-check"
            d="M88 136l24 24 56-56"
            fill="none"
            stroke="currentColor"
            strokeWidth={weight === "bold" ? 24 : 16}
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
          />
        ) : null}
        {motion === "scan" ? (
          <rect
            className="ai-scan"
            x="36"
            y="122"
            width="184"
            height="12"
            rx="6"
            fill="currentColor"
          />
        ) : null}
      </Glyph>
      {twin ? (
        <Glyph size={size} weight={motion === "fill" ? "fill" : weight} className="ai-b" />
      ) : null}
    </span>
  );
}
