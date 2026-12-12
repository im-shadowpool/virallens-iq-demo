"use client";

import {
  DotsThreeIcon,
  FolderOpenIcon,
  FolderSimpleIcon,
  PencilSimpleIcon,
  StarIcon,
  TrashIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import { type DocumentSummary, PROCESSING_STATUSES, type SpaceSummary } from "@viq/shared";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { DocumentActions } from "./document-actions";
import { FILE_KINDS, kindOfDoc } from "./file-icon";
import { formatBytes, overallProgress, STAGE_LABEL, timeAgo } from "./format";

/** dataTransfer type for a library document dragged onto a space. */
export const DOC_DRAG_TYPE = "application/x-viq-document";

const itemStyle = (i: number) => ({ "--i": i }) as React.CSSProperties;

/** The grid every library screen uses: roomy cards, more columns as the window widens. */
export const FILE_GRID = "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5";
export const FOLDER_GRID =
  "grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4";

/**
 * A file as a card: a little sheet of paper with the file's kind on it, then its name and
 * details. While it's being read, the sheet shows the stage and progress. Drag it onto a space
 * to move it there.
 */
export function FileCard({
  doc,
  index = 0,
  onNewVersion,
  location,
}: {
  doc: DocumentSummary;
  index?: number;
  onNewVersion: () => void;
  /** Where the file lives, shown when it appears outside its folder (search, favourites). */
  location?: string | null;
}) {
  const [dragging, setDragging] = useState(false);
  const kind = kindOfDoc(doc);
  const Glyph = FILE_KINDS[kind].icon;
  const v = doc.latest;
  const processing = PROCESSING_STATUSES.includes(v.status);
  const failed = v.status === "failed";
  const pct = overallProgress(v);
  const host = doc.sourceUrl ? new URL(doc.sourceUrl).hostname.replace(/^www\./, "") : null;
  const meta = [
    host ?? FILE_KINDS[kind].label,
    doc.current?.pageCount ? `${doc.current.pageCount} p.` : null,
    formatBytes(v.sizeBytes),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <li className="group/card rise relative min-w-0" style={itemStyle(index)}>
      <Link
        href={`/app/documents?id=${doc.id}`}
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData(DOC_DRAG_TYPE, doc.id);
          e.dataTransfer.setData("text/plain", doc.title);
          e.dataTransfer.effectAllowed = "move";
          setDragging(true);
        }}
        onDragEnd={() => setDragging(false)}
        className={cn(
          "group flex h-full flex-col overflow-hidden rounded-2xl border bg-card transition-[border-color,box-shadow,transform,opacity] duration-300 ease-out-expo hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[var(--shadow-soft)] focus-visible:outline-2 focus-visible:outline-ring motion-reduce:hover:translate-y-0",
          dragging && "scale-[0.97] opacity-50",
        )}
      >
        <span className="relative grid aspect-[4/3] place-items-center overflow-hidden bg-muted/60">
          {/* A sheet of paper: kind glyph and a few text lines, lifting a little on hover. */}
          <span className="relative flex h-[78%] w-[58%] translate-y-[14%] flex-col rounded-t-lg border border-b-0 bg-card p-[9%] shadow-[0_1px_2px_color-mix(in_oklch,var(--shadow-color)_8%,transparent)] transition-transform duration-500 ease-out-expo group-hover:translate-y-[8%] motion-reduce:transition-none">
            <Glyph weight="duotone" className="size-7 text-primary" />
            <span className="mt-3 block h-1.5 w-4/5 rounded-full bg-muted" />
            <span className="mt-1.5 block h-1.5 w-3/5 rounded-full bg-muted" />
            <span className="mt-1.5 block h-1.5 w-2/3 rounded-full bg-muted" />
          </span>
          <span className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
            {doc.starred ? (
              <span
                className="grid size-7 place-items-center rounded-full bg-background/90 text-warning"
                title="Favourite"
              >
                <StarIcon weight="fill" className="size-4" />
                <span className="sr-only">Favourite</span>
              </span>
            ) : null}
            {v.versionNo > 1 ? (
              <span className="rounded-full bg-background/90 px-2 py-0.5 text-sm font-medium text-muted-foreground">
                v{v.versionNo}
              </span>
            ) : null}
          </span>
          {processing ? (
            <span
              className="absolute inset-x-0 bottom-0 bg-background/92 px-3 py-2.5 backdrop-blur"
              role="status"
              aria-live="polite"
            >
              <span className="flex justify-between gap-2 text-sm">
                <span className="truncate text-muted-foreground">{STAGE_LABEL[v.status]}</span>
                <span className="font-mono text-subtle-foreground">{pct}%</span>
              </span>
              <Progress value={pct} className="mt-1.5 h-1" aria-label={`Processing, ${pct}%`} />
            </span>
          ) : failed ? (
            <span className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
              <WarningCircleIcon weight="fill" className="size-4 shrink-0" /> Couldn't be read
            </span>
          ) : null}
        </span>
        <span className="block min-w-0 px-3.5 pt-3 pb-3.5">
          <span className="block truncate font-medium" title={doc.title}>
            {doc.title}
          </span>
          <span className="mt-0.5 block truncate text-sm text-muted-foreground">
            {location ? (
              <>
                <FolderSimpleIcon className="mb-0.5 inline size-3.5 text-primary" /> {location} ·{" "}
              </>
            ) : null}
            {meta} · {timeAgo(doc.updatedAt)}
          </span>
        </span>
      </Link>
      {/* Top right, over the preview, so it never covers the name. Always there on touch screens. */}
      <div className="absolute top-2 right-2 opacity-100 transition-opacity duration-200 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/card:opacity-100 [@media(hover:hover)]:focus-within:opacity-100 [@media(hover:hover)]:has-[[data-state=open]]:opacity-100">
        <DocumentActions
          doc={doc}
          onNewVersion={onNewVersion}
          className="bg-background/90 text-muted-foreground shadow-xs backdrop-blur hover:bg-background"
        />
      </div>
    </li>
  );
}

/**
 * A space as a folder. It opens while hovered and while files (or a library document) are
 * dragged over it, which is also how you drop things into it.
 */
export function FolderCard({
  space,
  index = 0,
  onDropFiles,
  onDropDocument,
  onHoverTarget,
  onEdit,
  onDelete,
}: {
  space: SpaceSummary;
  index?: number;
  onDropFiles: (files: File[]) => void;
  onDropDocument: (documentId: string) => void;
  /** Tells the page which folder files would land in (for the drop label). */
  onHoverTarget: (name: string | null) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [over, setOver] = useState(false);
  const accepts = (e: React.DragEvent) =>
    e.dataTransfer.types.includes("Files") || e.dataTransfer.types.includes(DOC_DRAG_TYPE);
  const leave = () => {
    setOver(false);
    onHoverTarget(null);
  };

  return (
    <li className="rise relative min-w-0" style={itemStyle(index)}>
      <Link
        href={`/app?space=${space.id}`}
        onDragOver={(e) => {
          if (!accepts(e)) return;
          e.preventDefault();
          // A library file is moved into the folder; files from the computer are uploaded there.
          e.dataTransfer.dropEffect = e.dataTransfer.types.includes(DOC_DRAG_TYPE)
            ? "move"
            : "copy";
          if (!over) {
            setOver(true);
            if (e.dataTransfer.types.includes("Files")) onHoverTarget(space.name);
          }
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) leave();
        }}
        onDrop={(e) => {
          if (!accepts(e)) return;
          e.preventDefault();
          // Keep the window-level drop (upload to the library root) from also firing.
          e.stopPropagation();
          leave();
          const docId = e.dataTransfer.getData(DOC_DRAG_TYPE);
          if (docId) onDropDocument(docId);
          else if (e.dataTransfer.files.length) onDropFiles(Array.from(e.dataTransfer.files));
        }}
        data-over={over || undefined}
        className="group flex items-center gap-3 rounded-2xl border bg-card py-3 pr-12 pl-3.5 transition-[border-color,box-shadow,background-color,transform] duration-300 ease-out-expo hover:border-primary/30 hover:shadow-[var(--shadow-soft)] focus-visible:outline-2 focus-visible:outline-ring data-over:scale-[1.02] data-over:border-primary data-over:bg-primary-soft/50 data-over:shadow-[var(--shadow-lift)] motion-reduce:data-over:scale-100"
      >
        <span className="relative grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
          <FolderSimpleIcon
            weight="duotone"
            className="col-start-1 row-start-1 size-6 transition-[opacity,transform] duration-300 ease-out-expo group-hover:scale-90 group-hover:opacity-0 group-data-over:scale-90 group-data-over:opacity-0"
          />
          <FolderOpenIcon
            weight="duotone"
            className="col-start-1 row-start-1 size-6 scale-90 opacity-0 transition-[opacity,transform] duration-300 ease-out-expo group-hover:scale-100 group-hover:opacity-100 group-data-over:scale-110 group-data-over:opacity-100"
          />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium" title={space.name}>
            {space.name}
          </span>
          <span className="block truncate text-sm text-muted-foreground">
            {space.documentCount === 1 ? "1 file" : `${space.documentCount} files`} ·{" "}
            {timeAgo(space.updatedAt)}
          </span>
        </span>
      </Link>
      <div className="absolute top-1/2 right-2 -translate-y-1/2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Actions for ${space.name}`}
              className="rounded-full text-muted-foreground"
            >
              <DotsThreeIcon weight="bold" className="size-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem asChild>
              <Link href={`/app?space=${space.id}`}>
                <FolderOpenIcon /> Open
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onEdit}>
              <PencilSimpleIcon /> Rename and instructions
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={onDelete}>
              <TrashIcon /> Delete space
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </li>
  );
}

export function FileGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <ul className={FILE_GRID} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <li
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed placeholder list
          key={i}
          className="overflow-hidden rounded-2xl border bg-card"
        >
          <Skeleton className="aspect-[4/3] w-full rounded-none" />
          <div className="space-y-2 p-3.5">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function FolderGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <ul className={FOLDER_GRID} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <li
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed placeholder list
          key={i}
          className="flex items-center gap-3 rounded-2xl border bg-card p-3.5"
        >
          <Skeleton className="size-11 rounded-xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </li>
      ))}
    </ul>
  );
}
