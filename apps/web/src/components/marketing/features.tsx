"use client";

import { useGSAP } from "@gsap/react";
import {
  ChatCircleDotsIcon,
  CloudCheckIcon,
  FileTextIcon,
  LockKeyIcon,
  ScanIcon,
  TranslateIcon,
} from "@phosphor-icons/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import { type ReactNode, useRef } from "react";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./section-heading";

gsap.registerPlugin(useGSAP, ScrollTrigger);

function Card({
  title,
  children,
  art,
  className,
}: {
  title: string;
  children: ReactNode;
  art?: ReactNode;
  className?: string;
}) {
  return (
    <article
      data-card
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-3xl border bg-card p-7 transition-shadow duration-500 hover:shadow-[var(--shadow-lift)]",
        className,
      )}
    >
      {art}
      <h3 className="mt-auto text-xl font-semibold tracking-tight">{title}</h3>
      <div className="mt-2 text-muted-foreground">{children}</div>
    </article>
  );
}

function Art({
  src,
  width,
  height,
  className,
}: {
  src: string;
  width: number;
  height: number;
  className?: string;
}) {
  return (
    <div className="relative mb-6 flex h-52 items-center justify-center">
      <div
        aria-hidden
        className="absolute inset-x-6 bottom-0 h-24 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklch,var(--primary)_14%,transparent),transparent)]"
      />
      <Image
        src={src}
        alt=""
        width={width}
        height={height}
        className={cn(
          "relative h-full w-auto object-contain transition-transform duration-700 ease-(--ease-out-expo) group-hover:-translate-y-1.5 group-hover:scale-[1.03]",
          className,
        )}
      />
    </div>
  );
}

export function Features() {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-card]", {
          y: 40,
          autoAlpha: 0,
          duration: 1,
          ease: "expo.out",
          stagger: 0.1,
          scrollTrigger: { trigger: "[data-bento]", start: "top 80%", once: true },
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="features" className="scroll-mt-20 py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <SectionHeading eyebrow="Built for real documents" title="The parts other chat tools skip.">
          Contracts get revised. Reports are full of tables. Some files are not yours to share.
          ViralLens IQ is built around that.
        </SectionHeading>

        <div data-bento className="mt-14 grid gap-5 md:grid-cols-6">
          <Card
            title="Private by default"
            className="md:col-span-3"
            art={<Art src="/images/feature-privacy.webp" width={640} height={700} />}
          >
            Each account is walled off inside the database itself, not only in the app code. Your
            files are never searched for anyone else.
          </Card>

          <Card
            title="The newest version wins"
            className="md:col-span-3"
            art={
              <div className="relative">
                <Art src="/images/feature-versions.webp" width={609} height={844} />
                <div className="absolute right-0 bottom-6 space-y-2 text-sm">
                  <p className="rounded-lg border bg-card/90 px-3 py-1.5 text-muted-foreground line-through decoration-2 backdrop-blur">
                    Lease v1 · replaced
                  </p>
                  <p className="rounded-lg border border-primary/30 bg-primary-soft px-3 py-1.5 font-medium text-primary">
                    Lease v2 · used for answers
                  </p>
                </div>
              </div>
            }
          >
            Upload a new version and answers switch to it immediately. Older versions stay in your
            history but are never quoted.
          </Card>

          <Card
            title="Long PDFs and tables"
            className="md:col-span-2"
            art={<Art src="/images/feature-tables.webp" width={640} height={617} />}
          >
            Tables stay whole with their column headers, so a number never loses its meaning. Every
            passage keeps its page.
          </Card>

          <Card
            title="Know what's inside first"
            className="md:col-span-2"
            art={
              <div className="mb-6 h-52 rounded-2xl border bg-muted/50 p-4">
                <div className="flex items-center gap-2">
                  <FileTextIcon weight="duotone" className="size-5 text-primary" />
                  <span className="font-medium">Document brief</span>
                  <span className="ml-auto rounded-full bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary">
                    Lease
                  </span>
                </div>
                <dl className="mt-3 space-y-1.5 text-sm">
                  {[
                    ["Term", "12 months"],
                    ["Rent", "$2,400 / month"],
                    ["Notice", "60 days"],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">{k}</dt>
                      <dd className="font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-card px-2.5 py-1.5 text-sm">
                  <ChatCircleDotsIcon className="size-4 shrink-0 text-primary" />
                  <span className="truncate">Can I sublet the apartment?</span>
                </p>
              </div>
            }
          >
            Got a file from someone else? Each upload gets a short brief: what it is, the key facts
            with pages, and good first questions.
          </Card>

          <Card
            title="Delete means gone"
            className="md:col-span-2"
            art={<Art src="/images/feature-delete.webp" width={640} height={703} />}
          >
            The file, its text, its search index and the quotes in your chats are erased. Not
            hidden, erased.
          </Card>

          <Card
            title="5 GB of private cloud storage"
            className="md:col-span-2"
            art={
              <div className="mb-6 flex h-52 flex-col justify-center rounded-2xl border bg-muted/50 p-5">
                <div className="flex items-center gap-2">
                  <CloudCheckIcon weight="duotone" className="size-6 text-primary" />
                  <span className="font-medium">Your private cloud</span>
                  <LockKeyIcon className="ml-auto size-4 text-muted-foreground" />
                </div>
                <p className="mt-4 text-3xl font-semibold tracking-tight">
                  1.2 GB{" "}
                  <span className="text-base font-normal text-muted-foreground">of 5 GB</span>
                </p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-card">
                  <div className="h-full w-[24%] rounded-full bg-primary" />
                </div>
                <p className="mt-3 text-sm text-muted-foreground">
                  Encrypted at rest · links expire in 5 minutes
                </p>
              </div>
            }
          >
            Every account gets 5 GB, free. Every version you upload is kept and only you can open
            it.
          </Card>

          <Card
            title="Reads scans and photos"
            className="md:col-span-2"
            art={
              <div className="relative mb-6 h-52 overflow-hidden rounded-2xl border bg-muted/50 p-5">
                <div className="mx-auto h-full w-36 rotate-[-3deg] rounded-md bg-card p-3 shadow-[var(--shadow-soft)]">
                  {["w-4/5", "w-full", "w-11/12", "w-3/5", "w-full", "w-4/5", "w-2/3"].map(
                    (w, i) => (
                      <div
                        // biome-ignore lint/suspicious/noArrayIndexKey: decorative lines
                        key={i}
                        className={`mt-2 h-1.5 rounded-full bg-muted-foreground/25 first:mt-0 ${w}`}
                      />
                    ),
                  )}
                </div>
                <span className="absolute right-4 bottom-4 inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary-soft px-3 py-1 text-sm font-medium text-primary">
                  <ScanIcon className="size-4" /> Text found on 12 pages
                </span>
              </div>
            }
          >
            Scanned PDFs and phone photos of documents are read with OCR, tables included, and keep
            their page numbers for citations.
          </Card>

          <Card
            title="Notes in your language"
            className="md:col-span-2"
            art={
              <div className="mb-6 flex h-52 flex-col justify-center gap-3 rounded-2xl border bg-muted/50 p-5">
                <span className="flex items-center gap-2 font-medium">
                  <TranslateIcon weight="duotone" className="size-5 text-primary" /> Answer in
                </span>
                <div className="flex flex-wrap gap-2">
                  {["English", "हिन्दी", "తెలుగు", "தமிழ்", "বাংলা", "ಕನ್ನಡ", "मराठी", "ગુજરાતી"].map(
                    (l, i) => (
                      <span
                        key={l}
                        className={
                          i === 2
                            ? "rounded-full bg-primary px-3 py-1 text-sm font-medium text-primary-foreground"
                            : "rounded-full bg-card px-3 py-1 text-sm text-muted-foreground"
                        }
                      >
                        {l}
                      </span>
                    ),
                  )}
                </div>
                <p className="text-sm text-muted-foreground">+ Malayalam, Punjabi, Odia</p>
              </div>
            }
          >
            Answers, short notes, study guides and visual summaries in English or ten Indian
            languages. Download as PDF or Word.
          </Card>
        </div>
      </div>
    </section>
  );
}
