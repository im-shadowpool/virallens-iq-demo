"use client";

import {
  ArrowClockwiseIcon,
  CloudArrowUpIcon,
  GlobeIcon,
  MagnifyingGlassIcon,
  UploadSimpleIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import { UPLOAD_LIMITS } from "@viq/shared";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AddLinkDialog } from "@/components/spaces/add-link-dialog";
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
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Skeleton } from "@/components/ui/skeleton";
import { useDocuments } from "@/hooks/use-documents";
import { PAGE_WIDTH } from "@/lib/layout";
import { cn } from "@/lib/utils";
import { DocumentActions } from "./document-actions";
import { DropOverlay } from "./drop-overlay";
import { DocIcon } from "./file-icon";
import { formatBytes, timeAgo } from "./format";
import { ProcessingStatus } from "./processing-status";
import { UploadProgress } from "./upload-progress";
import { useFilePicker } from "./use-file-picker";
import { useUploads } from "./use-uploads";

function RowsSkeleton() {
  return (
    <div
      className="divide-y rounded-2xl border bg-card"
      role="status"
      aria-busy="true"
      aria-label="Loading documents"
    >
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-4 p-4">
          <Skeleton className="size-10 rounded-xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="hidden h-4 w-24 sm:block" />
        </div>
      ))}
    </div>
  );
}

export function LibraryView() {
  const { data, isPending, error, refetch, isRefetching } = useDocuments();
  const uploads = useUploads();
  const picker = useFilePicker(uploads.uploadFiles);
  const [query, setQuery] = useState("");
  const [linking, setLinking] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!data || !q) return data ?? [];
    return data.filter(
      (d) => d.title.toLowerCase().includes(q) || d.latest.filename.toLowerCase().includes(q),
    );
  }, [data, query]);

  return (
    <div className={cn(PAGE_WIDTH, "space-y-6 py-4 md:py-8")}>
      {picker.input}
      {uploads.versionPicker}
      <DropOverlay show={picker.dragging} />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Your documents</h2>
          <p className="mt-1 text-muted-foreground">
            {data ? `${data.length} of ${UPLOAD_LIMITS.maxDocumentsPerUser} · ` : ""}
            Answers always use the newest version of each document.
          </p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          {data && data.length > 0 ? (
            <InputGroup className="h-9 sm:w-64">
              <InputGroupAddon>
                <MagnifyingGlassIcon />
              </InputGroupAddon>
              <InputGroupInput
                placeholder="Search by name"
                aria-label="Search documents"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </InputGroup>
          ) : null}
          <Button variant="outline" onClick={() => setLinking(true)}>
            <GlobeIcon /> Add link
          </Button>
          <Button onClick={picker.open} disabled={uploads.busy}>
            <UploadSimpleIcon /> Upload
          </Button>
        </div>
      </div>

      <UploadProgress state={uploads.state} />
      <AddLinkDialog open={linking} onOpenChange={setLinking} />

      {isPending ? (
        <RowsSkeleton />
      ) : error ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <WarningCircleIcon />
            </EmptyMedia>
            <EmptyTitle>Your library didn't load</EmptyTitle>
            <EmptyDescription>{error.message}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={() => refetch()} disabled={isRefetching}>
              <ArrowClockwiseIcon /> Try again
            </Button>
          </EmptyContent>
        </Empty>
      ) : data.length === 0 ? (
        <button
          type="button"
          onClick={picker.open}
          className="group grid w-full place-items-center rounded-3xl border-2 border-dashed bg-card/50 px-6 py-20 text-center transition-colors hover:border-primary/50 hover:bg-primary-soft/30 focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span className="grid size-16 place-items-center rounded-2xl bg-primary-soft text-primary transition-transform duration-300 group-hover:-translate-y-1">
            <CloudArrowUpIcon weight="duotone" className="size-8" />
          </span>
          <span className="mt-5 text-xl font-semibold">Add your first document</span>
          <span className="mt-2 max-w-md text-muted-foreground">
            Drop files anywhere on this page, or click to choose. PDF (scanned too), Word, text,
            Markdown or a photo of a document, up to 25 MB and 500 pages each.
          </span>
        </button>
      ) : filtered.length === 0 ? (
        <p className="rounded-2xl border bg-card p-10 text-center text-muted-foreground">
          No documents match "{query}".
        </p>
      ) : (
        <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
          {filtered.map((doc) => {
            const v = doc.latest;
            const meta = [
              `v${v.versionNo}`,
              doc.current?.pageCount ? `${doc.current.pageCount} pages` : null,
              formatBytes(v.sizeBytes),
              `updated ${timeAgo(doc.updatedAt)}`,
            ].filter(Boolean);
            const newerProcessing = doc.current && doc.current.id !== v.id && v.status !== "failed";
            return (
              <li
                key={doc.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 transition-colors hover:bg-muted/40 sm:flex-nowrap"
              >
                <DocIcon doc={doc} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/app/documents?id=${doc.id}`}
                      className="truncate font-medium underline-offset-4 hover:underline"
                    >
                      {doc.title}
                    </Link>
                    {doc.documentType ? (
                      <Badge variant="secondary" className="hidden shrink-0 md:inline-flex">
                        {doc.documentType}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-0.5 truncate text-sm text-muted-foreground">
                    {meta.join(" · ")}
                    {newerProcessing
                      ? ` · v${doc.current?.versionNo} answers until v${v.versionNo} is ready`
                      : ""}
                  </p>
                  {v.status === "failed" && v.error ? (
                    <p className="mt-1 text-destructive">{v.error}</p>
                  ) : null}
                </div>
                <ProcessingStatus version={v} className="order-last w-full sm:order-none sm:w-56" />
                <DocumentActions doc={doc} onNewVersion={() => uploads.chooseVersionFor(doc)} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
