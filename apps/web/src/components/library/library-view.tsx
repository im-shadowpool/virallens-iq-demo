"use client";

import { CloudArrowUpIcon } from "@phosphor-icons/react";
import type { DocumentSummary, SpaceSummary } from "@viq/shared";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { usePageTitle } from "@/components/app/shell-context";
import { AnimatedIcon } from "@/components/site/animated-icon";
import { AddLinkDialog } from "@/components/spaces/add-link-dialog";
import { SpaceFormDialog } from "@/components/spaces/space-form-dialog";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/modal";
import { useDocuments, useMoveDocuments } from "@/hooks/use-documents";
import { useDeleteSpace, useSpaces } from "@/hooks/use-spaces";
import { cn } from "@/lib/utils";
import { DropOverlay } from "./drop-overlay";
import { FolderView } from "./folder-view";
import {
  FILE_GRID,
  FileCard,
  FileGridSkeleton,
  FOLDER_GRID,
  FolderCard,
  FolderGridSkeleton,
} from "./library-items";
import { ErrorPanel, LIBRARY_WIDTH, SectionHeading } from "./library-parts";
import {
  filterDocs,
  type KindFilter,
  LibraryToolbar,
  NewMenu,
  sortDocs,
  useSort,
} from "./library-toolbar";
import { UploadProgress } from "./upload-progress";
import { useFilePicker } from "./use-file-picker";
import { useUploads } from "./use-uploads";

/** The first-run screen: the whole page is a drop zone, with a button for phones and keyboards. */
function EmptyLibrary({ onChoose, onLink }: { onChoose: () => void; onLink: () => void }) {
  return (
    <div className="grid place-items-center rounded-3xl border-2 border-dashed bg-card/50 px-6 py-20 text-center rise">
      <button
        type="button"
        onClick={onChoose}
        className="group grid place-items-center rounded-2xl focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span className="grid size-16 place-items-center rounded-2xl bg-primary-soft text-primary">
          <AnimatedIcon icon={CloudArrowUpIcon} motion="lift" size={32} weight="duotone" />
        </span>
        <span className="mt-5 block text-xl font-semibold">Drop your first documents here</span>
      </button>
      <p className="mt-2 max-w-md text-muted-foreground">
        Drag files anywhere on this screen. PDF (scanned too), Word, text, Markdown or a photo of a
        document, up to 25 MB and 500 pages each.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button onClick={onChoose}>Choose files</Button>
        <Button variant="outline" onClick={onLink}>
          Save a web page
        </Button>
      </div>
    </div>
  );
}

function LibraryRoot() {
  const docs = useDocuments();
  const spaces = useSpaces();
  const uploads = useUploads();
  const picker = useFilePicker(uploads.uploadFiles);
  const move = useMoveDocuments();
  const del = useDeleteSpace();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<KindFilter>("all");
  const [sort, setSort] = useSort();
  const [dialog, setDialog] = useState<"link" | "space" | null>(null);
  const [editing, setEditing] = useState<SpaceSummary | null>(null);
  const [deleting, setDeleting] = useState<SpaceSummary | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  usePageTitle("Library");

  const all = docs.data ?? [];
  const q = query.trim().toLowerCase();
  const filtering = Boolean(q) || kind !== "all";
  // Like a drive: the top level shows loose files; a search looks inside every folder too.
  const files = sortDocs(
    filterDocs(filtering ? all : all.filter((d) => !d.spaceIds.length), query, kind),
    sort,
  );
  const favourites = filtering
    ? []
    : sortDocs(
        all.filter((d) => d.starred),
        sort,
      );
  const spaceName = (d: DocumentSummary) =>
    spaces.data?.find((s) => d.spaceIds.includes(s.id))?.name ?? null;
  const folders =
    kind === "all" ? (spaces.data ?? []).filter((s) => !q || s.name.toLowerCase().includes(q)) : [];
  const nothingYet = docs.isSuccess && spaces.isSuccess && !all.length && !spaces.data.length;

  return (
    <div className={cn(LIBRARY_WIDTH, "space-y-8 py-6 md:py-10")}>
      {picker.input}
      {uploads.versionPicker}
      <DropOverlay show={picker.dragging} target={dropTarget} />

      <div className="flex flex-wrap items-end justify-between gap-4 rise">
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold tracking-tight">Library</h1>
          <p className="mt-1 text-muted-foreground">
            Drop files anywhere to add them. Answers always use the newest version of each document.
          </p>
        </div>
        <NewMenu
          onSpace={() => setDialog("space")}
          onUpload={picker.open}
          onLink={() => setDialog("link")}
          busy={uploads.busy}
        />
      </div>

      {!nothingYet && (all.length > 0 || filtering) ? (
        <div className="rise" style={{ "--i": 1 } as React.CSSProperties}>
          <LibraryToolbar
            docs={all}
            query={query}
            onQuery={setQuery}
            kind={kind}
            onKind={setKind}
            sort={sort}
            onSort={setSort}
          />
        </div>
      ) : null}

      <UploadProgress state={uploads.state} />

      {docs.isPending || spaces.isPending ? (
        <div className="space-y-8" role="status" aria-busy="true" aria-label="Loading your library">
          <FolderGridSkeleton />
          <FileGridSkeleton />
        </div>
      ) : docs.error ? (
        <ErrorPanel
          title="Your library didn't load"
          message={docs.error.message}
          onRetry={() => docs.refetch()}
          busy={docs.isRefetching}
        />
      ) : nothingYet ? (
        <EmptyLibrary onChoose={picker.open} onLink={() => setDialog("link")} />
      ) : (
        <>
          {favourites.length ? (
            <section aria-label="Favourites">
              <SectionHeading count={favourites.length}>Favourites</SectionHeading>
              <ul className={FILE_GRID}>
                {favourites.map((d, i) => (
                  <FileCard
                    key={d.id}
                    doc={d}
                    index={i}
                    location={spaceName(d)}
                    onNewVersion={() => uploads.chooseVersionFor(d)}
                  />
                ))}
              </ul>
            </section>
          ) : null}

          {folders.length ? (
            <section aria-label="Spaces">
              <SectionHeading count={folders.length}>Spaces</SectionHeading>
              <ul className={FOLDER_GRID}>
                {folders.map((s, i) => (
                  <FolderCard
                    key={s.id}
                    space={s}
                    index={i}
                    onHoverTarget={setDropTarget}
                    onDropFiles={(f) => uploads.uploadFiles(f, { id: s.id, name: s.name })}
                    onDropDocument={(documentId) =>
                      move.mutate(
                        { documentIds: [documentId], spaceId: s.id },
                        {
                          onSuccess: () => toast.success(`Moved to ${s.name}.`),
                          onError: (e) => toast.error(e.message),
                        },
                      )
                    }
                    onEdit={() => setEditing(s)}
                    onDelete={() => setDeleting(s)}
                  />
                ))}
              </ul>
            </section>
          ) : null}

          <section aria-label="Files">
            <SectionHeading count={files.length}>Files</SectionHeading>
            {files.length ? (
              <ul className={FILE_GRID}>
                {files.map((d, i) => (
                  <FileCard
                    key={d.id}
                    doc={d}
                    index={i + folders.length}
                    location={filtering ? spaceName(d) : null}
                    onNewVersion={() => uploads.chooseVersionFor(d)}
                  />
                ))}
              </ul>
            ) : (
              <p className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground rise">
                {filtering
                  ? "Nothing matches. Try another name or type."
                  : all.length
                    ? "Every file is in a space. Drop more anywhere on this screen."
                    : "No files yet. Drop some anywhere on this screen."}
              </p>
            )}
            {files.length && folders.length ? (
              <p className="mt-4 hidden text-sm text-muted-foreground [@media(hover:hover)]:block">
                Tip: drag a file onto a space to move it there.
              </p>
            ) : null}
          </section>
        </>
      )}

      <AddLinkDialog open={dialog === "link"} onOpenChange={(o) => setDialog(o ? "link" : null)} />
      <SpaceFormDialog
        open={dialog === "space"}
        onOpenChange={(o) => setDialog(o ? "space" : null)}
      />
      {editing ? (
        <SpaceFormDialog open onOpenChange={(o) => !o && setEditing(null)} space={editing} />
      ) : null}
      <ConfirmModal
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete "${deleting?.name ?? ""}"?`}
        description="The space and its chats are erased. Its documents stay in your library."
        confirmLabel="Delete space"
        cancelLabel="Keep it"
        destructive
        busy={del.isPending}
        onConfirm={() =>
          deleting &&
          del.mutate(deleting.id, {
            onSuccess: () => {
              toast.success("Space deleted.");
              setDeleting(null);
            },
            onError: (e) => toast.error(e.message),
          })
        }
      />
    </div>
  );
}

/** /app is the library; /app?space=<id> opens one space as a folder inside it. */
export function LibraryView() {
  const spaceId = useSearchParams().get("space");
  return spaceId ? <FolderView key={spaceId} spaceId={spaceId} /> : <LibraryRoot />;
}
