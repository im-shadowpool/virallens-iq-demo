"use client";

import {
  ArrowRightIcon,
  CaretRightIcon,
  ChatCircleTextIcon,
  DotsThreeIcon,
  FilesIcon,
  FolderOpenIcon,
  NotebookIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import type { SpaceDetail } from "@viq/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { usePageTitle } from "@/components/app/shell-context";
import { CreateNotesDialog } from "@/components/notes/document-notes";
import { NoteRow } from "@/components/notes/notes-view";
import { AnimatedIcon } from "@/components/site/animated-icon";
import { AddDocumentsDialog } from "@/components/spaces/add-documents-dialog";
import { AddLinkDialog } from "@/components/spaces/add-link-dialog";
import { SpaceFormDialog } from "@/components/spaces/space-form-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmModal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { useDocuments, useMoveDocuments } from "@/hooks/use-documents";
import { useNotes } from "@/hooks/use-notes";
import { useDeleteSpace, useSpace } from "@/hooks/use-spaces";
import { cn } from "@/lib/utils";
import { DropOverlay } from "./drop-overlay";
import { timeAgo } from "./format";
import { DOC_DRAG_TYPE, FILE_GRID, FileCard, FileGridSkeleton } from "./library-items";
import { ErrorPanel, LIBRARY_WIDTH, SectionHeading } from "./library-parts";
import { NewMenu } from "./library-toolbar";
import { UploadProgress } from "./upload-progress";
import { useFilePicker } from "./use-file-picker";
import { useUploads } from "./use-uploads";

const rise = (i: number) => ({ "--i": i }) as React.CSSProperties;

function Breadcrumb({
  name,
  onDropDocument,
}: {
  name?: string;
  /** Dropping a file of this space on "Library" moves it out to the top level. */
  onDropDocument?: (id: string) => void;
}) {
  const [over, setOver] = useState(false);
  const accepts = (e: React.DragEvent) =>
    Boolean(onDropDocument) && e.dataTransfer.types.includes(DOC_DRAG_TYPE);
  return (
    <nav
      aria-label="Breadcrumb"
      className="flex min-w-0 items-center gap-1.5 text-muted-foreground"
    >
      <Link
        href="/app"
        onDragOver={(e) => {
          if (!accepts(e)) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = "move";
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          if (!accepts(e)) return;
          e.preventDefault();
          e.stopPropagation();
          setOver(false);
          const id = e.dataTransfer.getData(DOC_DRAG_TYPE);
          if (id) onDropDocument?.(id);
        }}
        data-over={over || undefined}
        className="-mx-2 rounded-lg px-2 py-1 transition-[background-color,color,box-shadow] duration-200 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring data-over:bg-primary-soft data-over:text-primary data-over:ring-2 data-over:ring-primary/40"
      >
        Library
      </Link>
      <CaretRightIcon className="size-3.5 shrink-0" />
      {name ? (
        <span aria-current="page" className="truncate text-foreground">
          {name}
        </span>
      ) : (
        <Skeleton className="h-4 w-28" />
      )}
    </nav>
  );
}

function FolderSkeleton() {
  return (
    <div
      className={cn(LIBRARY_WIDTH, "space-y-8 py-6 md:py-10")}
      role="status"
      aria-busy="true"
      aria-label="Opening space"
    >
      <Breadcrumb />
      <div className="flex items-center gap-4">
        <Skeleton className="size-14 rounded-2xl" />
        <div className="space-y-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-40" />
        </div>
      </div>
      <Skeleton className="h-20 w-full rounded-2xl" />
      <FileGridSkeleton count={4} />
    </div>
  );
}

function SpaceFolder({ space }: { space: SpaceDetail }) {
  const router = useRouter();
  const docs = useDocuments();
  const notes = useNotes();
  const move = useMoveDocuments();
  const uploads = useUploads(space.id);
  const picker = useFilePicker(uploads.uploadFiles);
  const del = useDeleteSpace();
  const [dialog, setDialog] = useState<"edit" | "add" | "link" | "delete" | "note" | null>(null);
  const close = (o: boolean) => !o && setDialog(null);
  usePageTitle(space.name);

  // From the library list, so a file dragged in or out moves at once.
  const members = (docs.data ?? []).filter((d) => d.spaceIds.includes(space.id));
  const favourites = members.filter((d) => d.starred);
  const ready = members.filter((d) => d.current);
  const memberIds = new Set(members.map((d) => d.id));
  const spaceNotes = (notes.data ?? []).filter((n) => memberIds.has(n.documentId));
  const moveOut = (id: string) =>
    move.mutate(
      { documentIds: [id], spaceId: null },
      {
        onSuccess: () => toast.success("Moved to your library."),
        onError: (e) => toast.error(e.message),
      },
    );

  return (
    <div className={cn(LIBRARY_WIDTH, "space-y-10 py-6 md:py-10")}>
      {picker.input}
      {uploads.versionPicker}
      <DropOverlay show={picker.dragging} target={space.name} />

      <div className="space-y-4 rise">
        <Breadcrumb name={space.name} onDropDocument={moveOut} />
        <div className="flex flex-wrap items-start gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary">
            <FolderOpenIcon weight="duotone" className="size-8" />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-3xl font-semibold tracking-tight text-balance">{space.name}</h1>
            <p className="mt-1 text-muted-foreground">
              {space.documentCount === 1 ? "1 file" : `${space.documentCount} files`} ·{" "}
              {space.conversations.length === 1 ? "1 chat" : `${space.conversations.length} chats`}{" "}
              · drop files anywhere to add them here, or drag one onto "Library" to move it out
            </p>
          </div>
          <div className="flex items-center gap-2">
            {ready.length ? (
              <Button asChild variant="outline" className="group h-10 rounded-[10px]">
                <Link href={`/app/ask?space=${space.id}`}>
                  <AnimatedIcon icon={ChatCircleTextIcon} motion="pop" size={16} /> Ask this space
                </Link>
              </Button>
            ) : null}
            <NewMenu
              onUpload={picker.open}
              onLink={() => setDialog("link")}
              uploadLabel="Upload files here"
              busy={uploads.busy}
            />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Space options"
                  className="rounded-full"
                >
                  <DotsThreeIcon weight="bold" className="size-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuItem onSelect={() => setDialog("add")}>
                  <FilesIcon /> Move files here
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setDialog("note")} disabled={!ready.length}>
                  <NotebookIcon /> New note
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setDialog("edit")}>
                  <PencilSimpleIcon /> Rename and instructions
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={() => setDialog("delete")}>
                  <TrashIcon /> Delete space
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setDialog("edit")}
        className="group block w-full rounded-2xl bg-muted/50 p-4 text-left transition-colors hover:bg-muted rise focus-visible:outline-2 focus-visible:outline-ring"
        style={rise(1)}
      >
        <span className="flex items-center justify-between gap-3">
          <span className="font-medium">Instructions</span>
          <span className="flex items-center gap-1.5 text-sm text-muted-foreground group-hover:text-foreground">
            <AnimatedIcon icon={PencilSimpleIcon} motion="tilt" size={14} /> Edit
          </span>
        </span>
        <span
          className={cn(
            "mt-1 line-clamp-3 block whitespace-pre-wrap",
            !space.instructions && "text-muted-foreground",
          )}
        >
          {space.instructions ||
            'None yet. Tell the assistant what you care about here, for example "focus on costs and deadlines".'}
        </span>
      </button>

      <UploadProgress state={uploads.state} />

      {favourites.length ? (
        <section aria-label="Favourites">
          <SectionHeading count={favourites.length}>Favourites</SectionHeading>
          <ul className={FILE_GRID}>
            {favourites.map((d, i) => (
              <FileCard
                key={d.id}
                doc={d}
                index={i + 2}
                onNewVersion={() => uploads.chooseVersionFor(d)}
              />
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-label="Files">
        <SectionHeading count={members.length}>Files</SectionHeading>
        {docs.isPending ? (
          <FileGridSkeleton count={4} />
        ) : docs.error ? (
          <ErrorPanel
            title="The files didn't load"
            message={docs.error.message}
            onRetry={() => docs.refetch()}
          />
        ) : members.length ? (
          <ul className={FILE_GRID}>
            {members.map((d, i) => (
              <FileCard
                key={d.id}
                doc={d}
                index={i + 2}
                onNewVersion={() => uploads.chooseVersionFor(d)}
              />
            ))}
          </ul>
        ) : (
          <div
            className="rounded-2xl border-2 border-dashed px-6 py-12 text-center rise"
            style={rise(2)}
          >
            <p className="font-medium">This space is empty</p>
            <p className="mt-1 text-muted-foreground">
              Drop files anywhere on this screen, or bring in documents you already have.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Button onClick={picker.open}>Choose files</Button>
              <Button variant="outline" onClick={() => setDialog("add")}>
                Move files here
              </Button>
            </div>
          </div>
        )}
      </section>

      <div className="grid gap-10 lg:grid-cols-2">
        <section aria-label="Chats in this space" className="min-w-0">
          <SectionHeading
            count={space.conversations.length}
            action={
              ready.length ? (
                <Button asChild variant="ghost" size="sm" className="group text-base">
                  <Link href={`/app/ask?space=${space.id}`}>
                    <AnimatedIcon icon={PlusIcon} motion="spin" size={16} /> New chat
                  </Link>
                </Button>
              ) : null
            }
          >
            Chats
          </SectionHeading>
          {space.conversations.length ? (
            <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
              {space.conversations.map((c, i) => (
                <li key={c.id} className="rise" style={rise(i)}>
                  <Link
                    href={`/app/ask?c=${c.id}`}
                    className="group flex min-w-0 items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                  >
                    <ChatCircleTextIcon className="size-4 shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1 truncate">{c.title}</span>
                    <span className="shrink-0 text-sm text-subtle-foreground">
                      {timeAgo(c.updatedAt)}
                    </span>
                    <ArrowRightIcon className="size-4 shrink-0 text-subtle-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary motion-reduce:transition-none" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-2xl border border-dashed p-6 text-muted-foreground">
              {ready.length
                ? "No chats yet. Start one and it will show up here."
                : "Chats appear here once the space has a document to search."}
            </p>
          )}
        </section>

        <section aria-label="Notes in this space" className="min-w-0">
          <SectionHeading
            count={notes.isPending ? undefined : spaceNotes.length}
            action={
              ready.length ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="group text-base"
                  onClick={() => setDialog("note")}
                >
                  <AnimatedIcon icon={PlusIcon} motion="spin" size={16} /> New note
                </Button>
              ) : null
            }
          >
            Notes
          </SectionHeading>
          {notes.isPending ? (
            <div className="space-y-2" role="status" aria-busy="true" aria-label="Loading notes">
              <Skeleton className="h-14 w-full rounded-2xl" />
              <Skeleton className="h-14 w-full rounded-2xl" />
            </div>
          ) : notes.error ? (
            <p className="text-destructive">Notes didn't load. {notes.error.message}</p>
          ) : spaceNotes.length ? (
            <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
              {spaceNotes.map((n) => (
                <NoteRow key={n.id} note={n} showDocument />
              ))}
            </ul>
          ) : (
            <p className="flex gap-2 rounded-2xl border border-dashed p-6 text-muted-foreground">
              <NotebookIcon className="mt-1 size-4 shrink-0" />
              <span>
                {ready.length
                  ? "No notes yet. Use New note to turn a file here into short notes, a summary, a study guide or a visual summary."
                  : "No notes yet. Notes can be made once a file here has been read."}
              </span>
            </p>
          )}
        </section>
      </div>

      <SpaceFormDialog open={dialog === "edit"} onOpenChange={close} space={space} />
      <AddDocumentsDialog
        open={dialog === "add"}
        onOpenChange={close}
        spaceId={space.id}
        library={docs.data ?? []}
        inSpace={members.map((d) => d.id)}
      />
      <CreateNotesDialog documents={members} open={dialog === "note"} onOpenChange={close} />
      <AddLinkDialog open={dialog === "link"} onOpenChange={close} spaceId={space.id} />
      <ConfirmModal
        open={dialog === "delete"}
        onOpenChange={close}
        title={`Delete "${space.name}"?`}
        description={`The space and its ${space.conversations.length === 1 ? "chat" : "chats"} are erased. Its files stay in your library.`}
        confirmLabel="Delete space"
        cancelLabel="Keep it"
        destructive
        busy={del.isPending}
        onConfirm={() =>
          del.mutate(space.id, {
            onSuccess: () => {
              toast.success("Space deleted.");
              router.push("/app");
            },
            onError: (e) => toast.error(e.message),
          })
        }
      />
    </div>
  );
}

export function FolderView({ spaceId }: { spaceId: string }) {
  const space = useSpace(spaceId);
  if (space.isPending) return <FolderSkeleton />;
  if (space.error) {
    const missing = "status" in space.error && space.error.status === 404;
    return (
      <div className={cn(LIBRARY_WIDTH, "space-y-6 py-6 md:py-10")}>
        <Breadcrumb name="Space" />
        {missing ? (
          <div className="grid place-items-center rounded-2xl border border-dashed px-6 py-14 text-center rise">
            <FolderOpenIcon weight="duotone" className="size-10 text-muted-foreground" />
            <p className="mt-3 text-lg font-medium">This space doesn't exist</p>
            <p className="mt-1 text-muted-foreground">It may have been deleted.</p>
            <Button asChild className="mt-5">
              <Link href="/app">Back to library</Link>
            </Button>
          </div>
        ) : (
          <ErrorPanel
            title="This space didn't open"
            message={space.error.message}
            onRetry={() => space.refetch()}
          />
        )}
      </div>
    );
  }
  return <SpaceFolder space={space.data} />;
}
