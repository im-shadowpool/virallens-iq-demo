"use client";

import {
  CornersInIcon,
  CornersOutIcon,
  PauseIcon,
  PlayIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
} from "@phosphor-icons/react/ssr";
import { useEffect, useRef, useState } from "react";
import { gsap, MQ, useGSAP } from "@/lib/motion";
import { cn } from "@/lib/utils";

const SRC = "/media/viral-lens-iq-showreel.mp4";
const POSTER = "/media/viral-lens-iq-showreel.webp";
const CAPTIONS = "/media/viral-lens-iq-showreel.en.vtt";
/** Surface radius in px, held constant on screen while the frame is scaled. */
const RADIUS = 18;
/** How small the frame is when it starts rising over the hero. */
const START = 0.56;

type IosVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

const control =
  "pointer-events-auto inline-flex h-11 items-center justify-center gap-2 rounded-full bg-ink/60 text-base font-medium text-cream ring-1 ring-cream/15 backdrop-blur-md transition-colors duration-200 hover:bg-ink/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream";

/**
 * The two-minute product tour, straight after the hero, with no heading. On large screens it rises
 * over the hero as a card and grows to fill the stage as you scroll, then holds while it plays: the
 * growth is the cue that this is the thing to watch. It plays muted while in view and pauses when
 * scrolled away; "Watch with sound" starts it again from the top with the narrator. Phones get the
 * same player at full width. Reduced motion: no growing and no autoplay, just the poster and a play
 * button.
 */
export function Showreel() {
  const root = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  /** Paused by the visitor: scrolling back into view must not restart it. */
  const held = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [heard, setHeard] = useState(false);
  const [full, setFull] = useState(false);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.stage, () => {
        const box = frame.current;
        const ui = controls.current;
        if (!box || !ui) return;
        const scale = { v: START };
        // Counter-scale the radius and the controls so both read at their real size throughout.
        const apply = () => {
          box.style.transform = `scale(${scale.v})`;
          box.style.borderRadius = `${RADIUS / scale.v}px`;
          ui.style.transform = `scale(${1 / scale.v})`;
        };
        apply();
        gsap.to(scale, {
          v: 1,
          ease: "none",
          onUpdate: apply,
          scrollTrigger: {
            trigger: root.current,
            start: "top bottom",
            end: "top top",
            scrub: true,
          },
        });
        return () => {
          box.style.transform = "";
          box.style.borderRadius = "";
          ui.style.transform = "";
        };
      });
    },
    { scope: root },
  );

  // Play muted while at least 40% of the frame is on screen; pause as soon as it leaves.
  useEffect(() => {
    const v = video.current;
    const box = frame.current;
    if (!v || !box) return;
    v.muted = true;
    const reduce = window.matchMedia(MQ.reduce);
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          if (!reduce.matches && !held.current) v.play().catch(() => {});
        } else if (!v.paused) {
          v.pause();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(box);
    return () => io.disconnect();
  }, []);

  const togglePlay = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) {
      held.current = false;
      v.play().catch(() => {});
    } else {
      held.current = true;
      v.pause();
    }
  };

  const toggleSound = () => {
    const v = video.current;
    if (!v) return;
    if (!heard) {
      // The first time, start over so the narration is heard from its first line.
      setHeard(true);
      v.currentTime = 0;
      v.muted = false;
      held.current = false;
      v.play().catch(() => {});
      return;
    }
    v.muted = !v.muted;
  };

  // Follow the real state, so leaving with Esc or the browser's own control also updates the button.
  useEffect(() => {
    const onChange = () => setFull(document.fullscreenElement === frame.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
      return;
    }
    const box = frame.current;
    const v = video.current as IosVideo | null;
    // iPhone has no element full screen: hand over to its own player, which has a Done button.
    if (box?.requestFullscreen) box.requestFullscreen().catch(() => {});
    else v?.webkitEnterFullscreen?.();
  };

  return (
    <section
      ref={root}
      aria-label="ViralLens IQ product tour"
      className="relative z-10 stage:h-[200svh]"
    >
      <div className="top-0 flex items-center justify-center px-2 py-2 md:px-3 md:py-3 stage:sticky stage:h-[100svh] stage:pt-24 stage:pb-3">
        <div
          ref={frame}
          className="relative aspect-video w-full max-w-[calc((100svh-6.75rem)*16/9)] overflow-hidden rounded-[18px] bg-ink shadow-[0_50px_100px_-50px_rgb(20_17_42/0.55)] ring-1 ring-ink/10 will-change-transform [&:fullscreen]:max-w-none [&:fullscreen]:transform-none! [&:fullscreen]:rounded-none!"
        >
          <video
            ref={video}
            className="size-full object-contain"
            poster={POSTER}
            preload="none"
            muted
            loop
            playsInline
            aria-label="ViralLens IQ product tour, 2 minutes 17 seconds"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
          >
            <source src={SRC} type="video/mp4" />
            <track kind="captions" src={CAPTIONS} srcLang="en" label="English" />
          </video>

          {/* Paused or not started yet (reduced motion, or autoplay blocked): one clear way in. */}
          <button
            type="button"
            onClick={togglePlay}
            aria-label="Play the tour"
            inert={playing}
            className={cn(
              "absolute top-1/2 left-1/2 grid size-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-cream/92 text-indigo shadow-[0_20px_40px_-18px_rgb(20_17_42/0.6)] transition-[opacity,scale] duration-300 ease-(--ease-expo) hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cream",
              playing ? "pointer-events-none scale-90 opacity-0" : "opacity-100 delay-300",
            )}
          >
            <PlayIcon size={34} weight="fill" className="translate-x-0.5" />
          </button>

          <div
            ref={controls}
            className="pointer-events-none absolute right-3 bottom-3 flex origin-bottom-right items-center gap-2 md:right-4 md:bottom-4 [:fullscreen_&]:right-6 [:fullscreen_&]:bottom-6 [:fullscreen_&]:transform-none!"
          >
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? "Pause" : "Play"}
              className={cn(control, "w-11")}
            >
              {playing ? (
                <PauseIcon size={20} weight="fill" />
              ) : (
                <PlayIcon size={20} weight="fill" />
              )}
            </button>
            <button
              type="button"
              onClick={toggleSound}
              aria-label={heard ? (muted ? "Unmute" : "Mute") : undefined}
              className={cn(control, heard ? "w-11" : "w-11 sm:w-auto sm:pr-5 sm:pl-4")}
            >
              {muted ? (
                <SpeakerSlashIcon size={20} weight="fill" />
              ) : (
                <SpeakerHighIcon size={20} weight="fill" />
              )}
              {/* On a phone the video is small, so the label is for screen readers only. */}
              {heard ? null : <span className="max-sm:sr-only">Watch with sound</span>}
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={full ? "Exit full screen" : "Full screen"}
              className={cn(control, "w-11")}
            >
              {full ? (
                <CornersInIcon size={20} weight="bold" />
              ) : (
                <CornersOutIcon size={20} weight="bold" />
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
