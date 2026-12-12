"use client";

import {
  ArrowClockwiseIcon,
  ArrowLeftIcon,
  ArrowSquareOutIcon,
  ChatCircleTextIcon,
  FileArrowUpIcon,
  NotebookIcon,
  SparkleIcon,
  TrashIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import { PROCESSING_STATUSES } from "@viq/shared";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { usePageTitle } from "@/components/app/shell-context";
import { DocumentNotes } from "@/components/notes/document-notes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { openOriginal, useDocument, useRetryVersion } from "@/hooks/use-documents";
import { cn } from "@/lib/utils";
import { DeleteDialog } from "./delete-dialog";
import { DocIcon } from "./file-icon";
import { formatBytes, formatDate } from "./format";
import { LIBRARY_WIDTH } from "./library-parts";
import { ProcessingStatus } from "./processing-status";
import { StageTracker } from "./stage-tracker";
import { UploadProgress } from "./upload-progress";
import { useUploads } from "./use-uploads";

function Section({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl border bg-card p-6", className)}>
      <h3 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
        {title}
      </h3>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function DocumentView() {
  const id = useSearchParams().get("id") ?? "";
  const router = useRouter();
  const { data: doc, isPending, error, refetch } = useDocument(id);
  const retry = useRetryVersion();
  const uploads = useUploads();
  const [confirmDelete, setConfirmDelete] = useState(false);
  usePageTitle(doc?.title);

  if (id && isPending) {
    return (
      <div className={cn(LIBRARY_WIDTH, "space-y-6 py-6 md:py-10")} aria-busy="true">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-48 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }
  if (error || !doc) {
    const missing = !id || (error && "status" in error && error.status === 404);
    return (
      <div className={cn(LIBRARY_WIDTH, "py-6 md:py-10")}>
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <WarningCircleIcon />
            </EmptyMedia>
            <EmptyTitle>
              {missing ? "This document doesn't exist" : "This document didn't load"}
            </EmptyTitle>
            <EmptyDescription>
              {missing ? "It may have been deleted." : (error?.message ?? "Please try again.")}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent className="flex-row justify-center">
            <Button variant="outline" asChild>
              <Link href="/app">Back to library</Link>
            </Button>
            {!missing ? (
              <Button onClick={() => refetch()}>
                <ArrowClockwiseIcon /> Try again
              </Button>
            ) : null}
          </EmptyContent>
        </Empty>
      </div>
    );
  }

  const latest = doc.latest;
  const processing = PROCESSING_STATUSES.includes(latest.status);
  const brief = doc.brief;

  return (
    <div className={cn(LIBRARY_WIDTH, "space-y-6 py-6 rise md:py-10")}>
      {uploads.versionPicker}
      <Link
        href="/app"
        className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" /> Library
      </Link>

      <div className="flex flex-wrap items-start gap-4">
        <DocIcon doc={doc} size="lg" />
        {/* Wide enough to read the title; when it isn't, the buttons move to the next line. */}
        <div className="min-w-0 grow basis-72">
          <h2 className="text-2xl font-semibold tracking-tight text-balance [overflow-wrap:anywhere]">
            {doc.title}
          </h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-muted-foreground">
            {doc.documentType ? <Badge variant="secondary">{doc.documentType}</Badge> : null}
            <span>
              {doc.current ? `Answers use version ${doc.current.versionNo}` : "Not searchable yet"}
              {doc.current?.pageCount ? ` · ${doc.current.pageCount} pages` : ""}
            </span>
            {doc.current?.ocrPages ? (
              <Badge variant="outline">
                {doc.current.pageCount === 1 && doc.current.ocrPages === 1
                  ? "Read with OCR"
                  : `${doc.current.ocrPages} scanned ${doc.current.ocrPages === 1 ? "page" : "pages"} read with OCR`}
              </Badge>
            ) : null}
            {doc.sourceUrl ? (
              <a
                href={doc.sourceUrl}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="max-w-full truncate underline-offset-4 hover:text-foreground hover:underline"
              >
                Saved from {new URL(doc.sourceUrl).hostname.replace(/^www\./, "")}
              </a>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild disabled={!doc.current}>
            <Link href={`/app/ask?doc=${doc.id}`} aria-disabled={!doc.current}>
              <ChatCircleTextIcon /> Ask about this
            </Link>
          </Button>
          <Button asChild variant="outline" disabled={!doc.current}>
            <a href="#notes">
              <NotebookIcon /> Notes
            </a>
          </Button>
          <Button
            variant="outline"
            onClick={() => uploads.chooseVersionFor(doc)}
            disabled={uploads.busy}
          >
            <FileArrowUpIcon /> New version
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Delete document"
            onClick={() => setConfirmDelete(true)}
          >
            <TrashIcon />
          </Button>
        </div>
      </div>

      <UploadProgress state={uploads.state} />

      {processing ? (
        <Section title={`Processing version ${latest.versionNo}`}>
          <StageTracker status={latest.status} progress={latest.progress} />
          <p className="mt-4 text-muted-foreground">
            {doc.current
              ? `Version ${doc.current.versionNo} keeps answering questions until this one is ready.`
              : "Usually under a minute. You can leave this page; processing continues."}
          </p>
        </Section>
      ) : null}

      {latest.status === "failed" ? (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-5"
        >
          <WarningCircleIcon weight="fill" className="size-6 shrink-0 text-destructive" />
          <div className="min-w-0 flex-1">
            <p className="font-medium">Version {latest.versionNo} couldn't be processed</p>
            <p className="text-muted-foreground">{latest.error}</p>
          </div>
          <Button
            variant="outline"
            disabled={retry.isPending}
            onClick={() =>
              retry.mutate(
                { documentId: doc.id, versionId: latest.id },
                { onSuccess: () => void refetch(), onError: (e) => toast.error(e.message) },
              )
            }
          >
            <ArrowClockwiseIcon /> Try again
          </Button>
        </div>
      ) : null}

      {doc.current?.notice ? (
        <p className="flex gap-2 rounded-2xl border border-warning/40 bg-warning/5 p-4">
          <WarningCircleIcon weight="fill" className="mt-0.5 size-5 shrink-0 text-warning" />
          {doc.current.notice}
        </p>
      ) : null}

      {brief ? (
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <Section title="Brief">
            <p className="flex gap-2 text-lg leading-relaxed">
              <SparkleIcon weight="fill" className="mt-1.5 size-4 shrink-0 text-primary" />
              {brief.summary}
            </p>
            {brief.parties.length ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {brief.parties.map((p) => (
                  <Badge key={p} variant="outline">
                    {p}
                  </Badge>
                ))}
              </div>
            ) : null}
            {brief.keyFacts.length ? (
              <dl className="mt-6 grid gap-3 sm:grid-cols-2">
                {brief.keyFacts.map((f) => (
                  <div key={f.label} className="rounded-xl bg-muted/60 p-3.5">
                    <dt className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
                      {f.label}
                      {f.page ? (
                        <span className="shrink-0 font-mono text-sm whitespace-nowrap">
                          p. {f.page}
                        </span>
                      ) : null}
                    </dt>
                    <dd className="mt-1 font-medium">{f.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            <p className="mt-5 text-sm text-subtle-foreground">
              Written automatically from the start of the document. Check details in the source.
            </p>
          </Section>
          <div className="space-y-6">
            {brief.suggestedQuestions.length ? (
              <Section title="Good first questions">
                <ul className="space-y-2">
                  {brief.suggestedQuestions.map((q) => (
                    <li key={q}>
                      <Link
                        href={`/app/ask?doc=${doc.id}&q=${encodeURIComponent(q)}`}
                        className="flex items-start gap-2 rounded-lg border px-3 py-2.5 transition-colors hover:border-primary/40 hover:bg-primary-soft/40"
                      >
                        <ChatCircleTextIcon className="mt-1 size-4 shrink-0 text-primary" />
                        {q}
                      </Link>
                    </li>
                  ))}
                </ul>
              </Section>
            ) : null}
            {brief.outline.length ? (
              <Section title="Outline">
                <ol className="list-inside list-decimal space-y-1 text-muted-foreground marker:text-subtle-foreground">
                  {brief.outline.map((o) => (
                    <li key={o}>{o}</li>
                  ))}
                </ol>
              </Section>
            ) : null}
          </div>
        </div>
      ) : doc.current && !processing ? (
        <Section title="Brief">
          <p className="text-muted-foreground">
            No brief this time (the AI service was busy). The document is fully searchable.
          </p>
        </Section>
      ) : null}

      <DocumentNotes documentId={doc.id} ready={Boolean(doc.current)} />

      <Section title="Versions">
        <ol className="relative space-y-1">
          {doc.versions.map((v) => {
            const isCurrent = doc.current?.id === v.id;
            return (
              <li
                key={v.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl px-2 py-3 hover:bg-muted/40"
              >
                <span
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-lg font-mono text-sm font-semibold",
                    isCurrent
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  v{v.versionNo}
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "truncate font-medium",
                      v.supersededAt && "text-muted-foreground",
                    )}
                  >
                    {v.filename}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(v.createdAt)} · {formatBytes(v.sizeBytes)}
                    {v.supersededAt
                      ? ` · replaced ${formatDate(v.supersededAt)}, never quoted`
                      : ""}
                  </p>
                </div>
                {isCurrent ? <Badge>Used for answers</Badge> : null}
                {!isCurrent && !v.supersededAt ? (
                  <ProcessingStatus version={v} className="sm:w-48" />
                ) : null}
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Open version ${v.versionNo}`}
                  onClick={() =>
                    openOriginal(doc.id, v.id).catch((e: Error) => toast.error(e.message))
                  }
                >
                  <ArrowSquareOutIcon />
                </Button>
              </li>
            );
          })}
        </ol>
      </Section>

      <DeleteDialog
        doc={doc}
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        onDeleted={() => router.replace("/app")}
      />
    </div>
  );
}
