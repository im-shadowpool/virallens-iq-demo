import type { Icon } from "@phosphor-icons/react";
import {
  ArrowsClockwiseIcon,
  ChartBarIcon,
  DownloadSimpleIcon,
  FilesIcon,
  FolderSimpleIcon,
  GlobeHemisphereWestIcon,
  HardDrivesIcon,
  LinkSimpleIcon,
  MicrophoneIcon,
  NotepadIcon,
  ScanIcon,
  SealCheckIcon,
  TableIcon,
  TranslateIcon,
} from "@phosphor-icons/react/ssr";
import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

type Item = { icon: Icon; label: string };

const ROWS: Item[][] = [
  [
    { icon: FilesIcon, label: "PDF, Word, Markdown and text" },
    { icon: ScanIcon, label: "Scans and photos read with OCR" },
    { icon: LinkSimpleIcon, label: "Web pages saved as copies" },
    { icon: TableIcon, label: "Tables kept whole" },
    { icon: NotepadIcon, label: "A brief for every upload" },
    { icon: ArrowsClockwiseIcon, label: "New versions swap in cleanly" },
    { icon: MicrophoneIcon, label: "Ask out loud" },
  ],
  [
    { icon: SealCheckIcon, label: "Every quote checked word for word" },
    { icon: TranslateIcon, label: "Answers in 11 languages" },
    { icon: DownloadSimpleIcon, label: "Notes as PDF or Word" },
    { icon: ChartBarIcon, label: "Charts only from checked figures" },
    { icon: FolderSimpleIcon, label: "Spaces for each project" },
    { icon: HardDrivesIcon, label: "5 GB of private storage" },
    { icon: GlobeHemisphereWestIcon, label: "Research mode, kept apart" },
  ],
];

/**
 * Everything it does, in two slow rows running in opposite directions at the foot of the indigo
 * band. Hovering pauses them. Screen readers get one plain list; reduced motion gets the rows
 * standing still and wrapped, with no duplicate copy.
 */
export function FeatureMarquee() {
  return (
    <section aria-labelledby="features-title" className="pb-16 md:pb-24">
      <h2
        id="features-title"
        className="px-6 text-center font-mono text-sm tracking-[0.06em] text-cream/70 uppercase"
      >
        Everything it does
      </h2>
      <ul className="sr-only">
        {ROWS.flat().map((item) => (
          <li key={item.label}>{item.label}</li>
        ))}
      </ul>
      <div
        aria-hidden
        className="marquee mt-8 flex flex-col gap-3 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_7%,#000_93%,transparent)] motion-reduce:[mask-image:none]"
      >
        {ROWS.map((row, r) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: two fixed rows
            key={r}
            data-reverse={r === 1 ? "" : undefined}
            className="marquee-track flex w-max motion-reduce:w-auto motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-3 motion-reduce:px-6"
            style={{ "--marquee-time": r === 0 ? "52s" : "60s" } as CSSProperties}
          >
            {[...row, ...row].map((item, i) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: the row is drawn twice for the loop
                key={i}
                className={cn(
                  "mr-3 inline-flex shrink-0 items-center gap-2.5 rounded-full bg-cream/8 py-3 pr-5 pl-4 whitespace-nowrap text-cream ring-1 ring-cream/16",
                  i >= row.length && "motion-reduce:hidden",
                )}
              >
                <item.icon size={20} className="text-cream/80" />
                {item.label}
              </span>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
