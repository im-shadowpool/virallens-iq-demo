"use client";

import { EnvelopeSimpleIcon, LockSimpleIcon, ScanIcon } from "@phosphor-icons/react/ssr";
import { usePathname } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import { LIBRARY, PAPER } from "@/components/marketing/samples";
import { Cite, InkLines, Marker, Sheet, Stamp } from "@/components/site/paper";

const i = (n: number, extra?: Record<string, string>) => ({ "--i": n, ...extra }) as CSSProperties;

/**
 * Paper props beside the auth form, one set per page. They deal in once on load (CSS, no loops)
 * and are hidden on small screens, where the form is all you need.
 */
export function AuthProps() {
  const path = usePathname().replace(/\/$/, "");
  let props: ReactNode;
  let caption: string;
  switch (path) {
    case "/sign-up":
      props = <FirstSheet />;
      caption = "Three promises, kept in code.";
      break;
    case "/forgot-password":
      props = <Envelope label="Reset link" note="Works once, for one hour" />;
      caption = "We'll email you a link to choose a new one.";
      break;
    case "/reset-password":
      props = <LockSheet />;
      caption = "Choose a new password, then sign in.";
      break;
    case "/check-email":
      props = <Envelope label="Verify your email" note="Works for 24 hours" stamped />;
      caption = "One click in your inbox and you're in.";
      break;
    default:
      props = <Library />;
      caption = "Your documents are where you left them.";
  }
  return (
    <div aria-hidden className="relative hidden h-full min-h-[560px] lg:block">
      <div className="absolute inset-0 grid place-items-center">{props}</div>
      <p
        data-intro="rise"
        style={i(5)}
        className="absolute right-0 bottom-0 left-0 text-center font-display text-2xl font-semibold tracking-[-0.02em] text-ink"
      >
        {caption}
      </p>
    </div>
  );
}

function Library() {
  return (
    <div className="relative h-[460px] w-[480px]">
      <div className="absolute top-0 left-6 w-[62%]">
        <Sheet
          data-intro="deal"
          style={i(0, { "--deal-r": "-12deg" })}
          className="aspect-[1/1.25] -rotate-[8deg]"
          header={<span>{LIBRARY.notes}</span>}
        >
          <InkLines widths={[80, 92, 66, 88, 74, 90]} />
        </Sheet>
      </div>
      <div className="absolute top-6 right-0 w-[62%]">
        <Sheet
          data-intro="deal"
          style={i(1, { "--deal-r": "12deg" })}
          className="aspect-[1/1.25] rotate-[6deg]"
          header={<span className="ml-auto">{LIBRARY.scan}</span>}
        >
          <span className="relative block">
            <InkLines widths={[86, 70, 92]} />
            <span className="absolute -inset-2 rounded-[3px] border-[1.5px] border-dashed border-indigo/60" />
          </span>
        </Sheet>
      </div>
      <div className="absolute top-20 left-[18%] w-[64%]">
        <Sheet
          data-intro="deal"
          style={i(2, { "--deal-r": "3deg" })}
          className="rotate-[1deg] p-6"
          header={<span>{PAPER.file}</span>}
        >
          <p className="font-paper font-semibold">{PAPER.section}</p>
          <p className="mt-1.5 font-paper text-[15px] leading-relaxed text-ink/80">
            ...students in the later-start group <Marker data-intro="mark">{PAPER.quote}</Marker>
            <Cite n={1} />
            ...
          </p>
        </Sheet>
      </div>
    </div>
  );
}

const PROMISES = [
  "Every answer cites the passage it came from.",
  "When your documents don't say, it says so.",
  "Delete means gone, quotes included.",
];

function FirstSheet() {
  return (
    <div className="relative w-[440px]">
      <Sheet
        data-intro="deal"
        style={i(0, { "--deal-r": "-6deg" })}
        className="-rotate-[2deg] p-8"
        header={
          <>
            <span>welcome.pdf</span>
            <span>p. 1</span>
          </>
        }
        folio="1"
      >
        <p className="font-paper text-2xl font-semibold">Your first document</p>
        <ul className="mt-5 flex flex-col gap-4">
          {PROMISES.map((p, n) => (
            <li key={p} className="flex items-start gap-3 font-paper text-[17px] leading-snug">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="mt-0.5 size-6 shrink-0 text-indigo"
              >
                <circle cx="12" cy="12" r="11" className="fill-indigo-soft" />
                <path
                  data-intro="draw"
                  style={i(2 + n * 2)}
                  pathLength={1}
                  d="M7 12.5l3.2 3.2L17 9"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {p}
            </li>
          ))}
        </ul>
      </Sheet>
      <div className="absolute -right-8 -bottom-8" data-intro="pop" style={i(8)}>
        <span className="flex items-center gap-2 rounded-full bg-sheet px-4 py-2.5 text-ink shadow-[var(--shadow-sheet-lift)]">
          <ScanIcon weight="bold" className="size-5 text-indigo" />
          Scans read with OCR
        </span>
      </div>
    </div>
  );
}

function Envelope({
  label,
  note,
  stamped = false,
}: {
  label: string;
  note: string;
  stamped?: boolean;
}) {
  return (
    <div className="relative h-[340px] w-[460px]">
      {/* The letter, half out of its envelope. */}
      <div
        data-intro="rise"
        style={i(1)}
        className="absolute top-0 left-1/2 w-[78%] -translate-x-1/2"
      >
        <Sheet className="h-[230px] p-6">
          <p className="flex items-center gap-2 font-medium">
            <EnvelopeSimpleIcon className="size-5 text-indigo" />
            {label}
          </p>
          <p className="mt-2 font-mono text-sm text-ink-soft">{note}</p>
          <InkLines className="mt-4" widths={[92, 78, 64]} />
        </Sheet>
      </div>
      <svg
        aria-hidden="true"
        data-intro="deal"
        style={i(0, { "--deal-r": "0deg" })}
        viewBox="0 0 460 200"
        className="absolute bottom-0 left-0 w-full drop-shadow-[0_24px_30px_rgb(42_31_92/0.22)]"
      >
        <path
          d="M0 14 Q0 0 14 0 L446 0 Q460 0 460 14 L460 186 Q460 200 446 200 L14 200 Q0 200 0 186Z"
          fill="#f6ecda"
        />
        <path
          d="M0 14 L230 128 L460 14 L460 186 Q460 200 446 200 L14 200 Q0 200 0 186Z"
          fill="#efe2c9"
        />
        <path d="M0 200 L200 96 M460 200 L260 96" stroke="rgb(20 17 42 / 0.08)" strokeWidth="2" />
      </svg>
      {stamped ? (
        <div data-intro="pop" style={i(4)} className="absolute right-6 bottom-10">
          <Stamp className="rotate-[-10deg] bg-sheet/50 text-base">Sent</Stamp>
        </div>
      ) : null}
    </div>
  );
}

function LockSheet() {
  return (
    <div className="relative w-[400px]">
      <Sheet
        data-intro="deal"
        style={i(0, { "--deal-r": "5deg" })}
        className="rotate-[2deg] p-8"
        header={<span>account</span>}
      >
        <div className="grid place-items-center py-6">
          <span className="grid size-24 place-items-center rounded-full bg-indigo text-cream">
            <LockSimpleIcon weight="bold" className="size-11" />
          </span>
        </div>
        <p className="text-center font-paper text-xl font-semibold">A new password</p>
        <div className="mt-5 flex justify-center gap-2">
          {Array.from({ length: 10 }, (_, n) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed decorative dots
              key={n}
              data-intro="pop"
              style={i(2 + n * 0.4)}
              className="size-3 rounded-full bg-ink/70"
            />
          ))}
        </div>
      </Sheet>
    </div>
  );
}
