"use client";

import {
  ArrowClockwiseIcon,
  ArrowLeftIcon,
  FileDocIcon,
  FilePdfIcon,
  NotebookIcon,
  TrashIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import { NOTE_KIND_INFO, type NoteSummary, nativeLanguageName } from "@viq/shared";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Forward } from "@/components/app/redirect";
import { usePageTitle } from "@/components/app/shell-context";
import { timeAgo } from "@/components/library/format";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { ConfirmModal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { downloadDocx, useCreateNote, useDeleteNote, useNote } from "@/hooks/use-notes";
import { PAGE_WIDTH } from "@/lib/layout";
import { cn } from "@/lib/utils";
import { NoteDocument } from "./note-document";

/**
 * PDF through the browser's own print engine: it shapes every Indian script correctly, keeps the
 * charts sharp, and needs no server. The document title becomes the suggested file name.
 */
export function printNote(title: string) {
  const before = document.title;
  const closed = [
    ...document.querySelectorAll<HTMLDetailsElement>("[data-print-root] details"),
  ].filter((d) => !d.open);
  for (const d of closed) d.open = true;
  document.title = title;
  const restore = () => {
    document.title = before;
    for (const d of closed) d.open = false;
    window.removeEventListener("afterprint", restore);
  };
  window.addEventListener("afterprint", restore);
  window.print();
}

export function NoteStatus({ note }: { note: NoteSummary }) {
  if (note.status === "generating")
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-primary">
        <Spinner className="size-3.5" /> Writing…
      </span>
    );
  if (note.status === "failed")
    return <span className="text-sm text-destructive">Couldn't be written</span>;
  return null;
}

/** One row in a notes list (here and on a document's page). */
export function NoteRow({ note, showDocument }: { note: NoteSummary; showDocument?: boolean }) {
  return (
    <li>
      <Link
        href={`/app/notes?id=${note.id}`}
        className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
          <NotebookIcon weight="duotone" className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">
            {NOTE_KIND_INFO[note.kind].label}
            {showDocument ? (
              <span className="font-normal text-muted-foreground"> · {note.documentTitle}</span>
            ) : null}
          </span>
          <span className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
            <span lang={note.language}>{nativeLanguageName(note.language)}</span>
            <span>· {timeAgo(note.createdAt)}</span>
            {note.outdated ? <span>· made from an older version</span> : null}
          </span>
        </span>
        <NoteStatus note={note} />
      </Link>
    </li>
  );
}

function NoteDetailView({ id }: { id: string }) {
  const router = useRouter();
  const { data: note, isPending, error, refetch } = useNote(id);
  const del = useDeleteNote();
  const create = useCreateNote();
  const [confirm, setConfirm] = useState(false);
  const [downloading, setDownloading] = useState(false);
  usePageTitle(note ? (note.content?.title ?? note.title) : null);

  if (isPending)
    return (
      <div className="space-y-4" role="status" aria-busy="true" aria-label="Loading notes">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  if (error || !note) {
    const missing = error && "status" in error && error.status === 404;
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <WarningCircleIcon />
          </EmptyMedia>
          <EmptyTitle>{missing ? "These notes don't exist" : "These notes didn't load"}</EmptyTitle>
          <EmptyDescription>
            {missing
              ? "They may have been deleted, or their document was."
              : (error?.message ?? "Please try again.")}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent className="flex-row justify-center">
          <Button variant="outline" asChild>
            <Link href="/app">Back to library</Link>
          </Button>
          {!missing ? <Button onClick={() => refetch()}>Try again</Button> : null}
        </EmptyContent>
      </Empty>
    );
  }

  const ready = note.status === "ready" && note.content;
  return (
    <div className="space-y-6">
      <div data-print-hide className="flex flex-wrap items-center gap-2">
        <Link
          href={`/app/documents?id=${note.documentId}`}
          className="mr-auto inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeftIcon className="size-4" /> {note.documentTitle}
        </Link>
        {ready ? (
          <>
            <Button variant="outline" onClick={() => printNote(note.content?.title ?? note.title)}>
              <FilePdfIcon /> PDF
            </Button>
            <Button
              variant="outline"
              disabled={downloading}
              onClick={async () => {
                setDownloading(true);
                try {
                  await downloadDocx(note.id, note.content?.title ?? note.title);
                } catch (e) {
                  toast.error((e as Error).message);
                } finally {
                  setDownloading(false);
                }
              }}
            >
              {downloading ? <Spinner /> : <FileDocIcon />} Word
            </Button>
          </>
        ) : null}
        <Button
          variant="ghost"
          size="icon"
          aria-label="Delete these notes"
          onClick={() => setConfirm(true)}
        >
          <TrashIcon />
        </Button>
      </div>

      {note.outdated ? (
        <p data-print-hide className="rounded-xl bg-warning/10 p-3 text-warning">
          A newer version of "{note.documentTitle}" has replaced the one these notes were made from.
        </p>
      ) : null}

      {note.status === "generating" ? (
        <div className="rounded-2xl border bg-card p-6" role="status" aria-live="polite">
          <p className="flex items-center gap-2 font-medium">
            <Spinner /> Writing your {NOTE_KIND_INFO[note.kind].label.toLowerCase()}
          </p>
          <p className="mt-1 text-muted-foreground">
            Reading "{note.documentTitle}". Usually 10 to 40 seconds; you can leave this page.
          </p>
          <div className="mt-6 space-y-3" aria-hidden>
            <Skeleton className="h-7 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-28 w-full rounded-2xl" />
          </div>
        </div>
      ) : note.status === "failed" ? (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-5"
        >
          <WarningCircleIcon weight="fill" className="size-6 shrink-0 text-destructive" />
          <p className="min-w-0 flex-1">{note.error ?? "These notes couldn't be written."}</p>
          <Button
            variant="outline"
            disabled={create.isPending}
            onClick={() =>
              create.mutate(
                { documentId: note.documentId, kind: note.kind, language: note.language },
                {
                  onSuccess: (n) => router.replace(`/app/notes?id=${n.id}`),
                  onError: (e) => toast.error(e.message),
                },
              )
            }
          >
            <ArrowClockwiseIcon /> Try again
          </Button>
        </div>
      ) : (
        <NoteDocument note={note} />
      )}

      <ConfirmModal
        open={confirm}
        onOpenChange={setConfirm}
        title="Delete these notes?"
        description="The document itself stays. You can write new notes from it any time."
        confirmLabel="Delete"
        cancelLabel="Keep them"
        destructive
        busy={del.isPending}
        onConfirm={() =>
          del.mutate(note.id, {
            onSuccess: () => {
              setConfirm(false);
              toast.success("Notes deleted.");
              router.replace(`/app/documents?id=${note.documentId}`);
            },
            onError: (e) => toast.error(e.message),
          })
        }
      />
    </div>
  );
}

/** One note. Notes have no list page of their own: they live in their document and its spaces. */
export function NotesView() {
  const id = useSearchParams().get("id");
  if (!id) return <Forward to={() => "/app"} />;
  return (
    <div className={cn(PAGE_WIDTH, "py-4 md:py-8")}>
      <NoteDetailView id={id} />
    </div>
  );
}
