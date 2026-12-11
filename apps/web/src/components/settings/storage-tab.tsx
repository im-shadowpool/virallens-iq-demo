"use client";

import { ArrowClockwiseIcon, CloudCheckIcon, LockKeyIcon, TrashIcon } from "@phosphor-icons/react";
import { type StorageKind, UPLOAD_LIMITS } from "@viq/shared";
import Link from "next/link";
import { useState } from "react";
import { DeleteDialog } from "@/components/library/delete-dialog";
import { FileIcon } from "@/components/library/file-icon";
import { formatBytes } from "@/components/library/format";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useStorage } from "@/hooks/use-account";
import { SettingsSection } from "./section";
import { MeterBar, usedShare } from "./storage-meter";

const KIND_LABEL: Record<StorageKind, string> = {
  pdf: "PDFs",
  word: "Word documents",
  text: "Text and Markdown",
  web: "Saved web pages",
  image: "Photos and scans",
  older: "Older versions",
};

export function StorageTab() {
  const { data, isPending, error, refetch, isRefetching } = useStorage();
  const [deleting, setDeleting] = useState<{ id: string; title: string; versions: number } | null>(
    null,
  );

  if (isPending)
    return (
      <div className="space-y-6" role="status" aria-busy="true" aria-label="Loading storage">
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  if (error || !data)
    return (
      <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5">
        <p>{error?.message ?? "Storage didn't load."}</p>
        <Button variant="outline" className="mt-3" onClick={() => refetch()}>
          <ArrowClockwiseIcon /> Try again
        </Button>
      </div>
    );

  const share = usedShare(data);
  const free = Math.max(0, data.quotaBytes - data.usedBytes);
  const maxKind = Math.max(...data.byKind.map((k) => k.bytes), 1);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 font-semibold">
              <CloudCheckIcon weight="duotone" className="size-6 text-primary" /> Your private cloud
            </p>
            <p className="mt-3 text-4xl font-semibold tracking-tight">
              {formatBytes(data.usedBytes)}
              <span className="text-xl font-normal text-muted-foreground">
                {" "}
                of {formatBytes(data.quotaBytes)}
              </span>
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => refetch()} disabled={isRefetching}>
            <ArrowClockwiseIcon /> Refresh
          </Button>
        </div>
        <MeterBar share={share} className="mt-5 h-2.5" />
        <p className="mt-2 text-muted-foreground">
          {formatBytes(free)} free · {data.documentCount}{" "}
          {data.documentCount === 1 ? "document" : "documents"} · {data.fileCount}{" "}
          {data.fileCount === 1 ? "file" : "files"} (every version counts)
        </p>
        {share >= 0.9 ? (
          <p className="mt-3 rounded-xl bg-warning/10 p-3 text-warning">
            You're close to your 5 GB. Delete documents you no longer need to make room.
          </p>
        ) : null}
        <ul className="mt-5 grid gap-2 text-muted-foreground sm:grid-cols-2">
          <li className="flex gap-2">
            <LockKeyIcon className="mt-1 size-4 shrink-0 text-primary" /> Files sit in a private,
            encrypted bucket. Only you can open them, through links that expire in 5 minutes.
          </li>
          <li className="flex gap-2">
            <TrashIcon className="mt-1 size-4 shrink-0 text-primary" /> Deleting a document removes
            every version, its search index and the answers that quoted it.
          </li>
        </ul>
      </section>

      <SettingsSection title="What's using space">
        {data.byKind.length === 0 ? (
          <p className="px-5 py-6 text-muted-foreground">
            Nothing yet.{" "}
            <Link href="/app" className="text-primary underline-offset-4 hover:underline">
              Upload your first document
            </Link>
            . Files up to {UPLOAD_LIMITS.maxFileBytes / 1024 / 1024} MB each.
          </p>
        ) : (
          <ul className="space-y-3 px-5 py-4">
            {data.byKind.map((k) => (
              <li
                key={k.kind}
                className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 sm:grid-cols-[minmax(0,12rem)_1fr_auto]"
              >
                <span className="truncate">
                  {KIND_LABEL[k.kind]}{" "}
                  <span className="text-sm text-muted-foreground">({k.files})</span>
                </span>
                <span className="h-3 overflow-hidden" aria-hidden>
                  <span
                    className="bar-grow block h-full rounded-r-[4px] bg-primary"
                    style={{ width: `${Math.max(1.5, (k.bytes / maxKind) * 100)}%` }}
                  />
                </span>
                <span className="text-right tabular-nums">{formatBytes(k.bytes)}</span>
              </li>
            ))}
          </ul>
        )}
      </SettingsSection>

      {data.largest.length ? (
        <SettingsSection
          title="Largest documents"
          description="All versions of each document together."
        >
          <ul>
            {data.largest.map((d) => (
              <li
                key={d.documentId}
                className="flex items-center gap-3 border-b px-5 py-3 last:border-b-0"
              >
                <FileIcon mimeType={d.mimeType} className="size-9" />
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/app/documents?id=${d.documentId}`}
                    className="block truncate font-medium underline-offset-4 hover:underline"
                  >
                    {d.title}
                  </Link>
                  <span className="text-sm text-muted-foreground">
                    {formatBytes(d.bytes)}
                    {d.versions > 1 ? ` · ${d.versions} versions` : ""}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Delete ${d.title}`}
                  onClick={() =>
                    setDeleting({ id: d.documentId, title: d.title, versions: d.versions })
                  }
                >
                  <TrashIcon />
                </Button>
              </li>
            ))}
          </ul>
        </SettingsSection>
      ) : null}

      {deleting ? (
        <DeleteDialog
          doc={{ id: deleting.id, title: deleting.title, versionCount: deleting.versions }}
          open
          onOpenChange={(o) => !o && setDeleting(null)}
          onDeleted={() => {
            setDeleting(null);
            void refetch();
          }}
        />
      ) : null}
    </div>
  );
}
