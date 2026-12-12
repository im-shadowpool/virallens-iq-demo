"use client";

import {
  ArrowSquareOutIcon,
  ChatCircleTextIcon,
  DotsThreeIcon,
  FileArrowUpIcon,
  FolderSimpleIcon,
  FoldersIcon,
  PencilSimpleIcon,
  StarIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import type { DocumentSummary } from "@viq/shared";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { openOriginal, useMoveDocuments, useStarDocument } from "@/hooks/use-documents";
import { useSpaces } from "@/hooks/use-spaces";
import { cn } from "@/lib/utils";
import { DeleteDialog } from "./delete-dialog";
import { RenameDialog } from "./rename-dialog";

export function DocumentActions({
  doc,
  onNewVersion,
  onDeleted,
  className,
}: {
  doc: DocumentSummary;
  onNewVersion: () => void;
  onDeleted?: () => void;
  className?: string;
}) {
  const [dialog, setDialog] = useState<"delete" | "rename" | null>(null);
  const version = doc.current ?? doc.latest;
  const spaces = useSpaces();
  const move = useMoveDocuments();
  const star = useStarDocument();
  const filed = doc.spaceIds.length > 0;
  const targets = (spaces.data ?? []).filter((s) => !doc.spaceIds.includes(s.id));
  const moveTo = (spaceId: string | null, name: string) =>
    move.mutate(
      { documentIds: [doc.id], spaceId },
      {
        onSuccess: () => toast.success(`Moved to ${name}.`),
        onError: (e) => toast.error(e.message),
      },
    );

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Actions for ${doc.title}`}
            className={cn("rounded-full", className)}
          >
            <DotsThreeIcon weight="bold" className="size-5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuItem asChild disabled={!doc.current}>
            <Link href={`/app/ask?doc=${doc.id}`}>
              <ChatCircleTextIcon /> Ask about this
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() =>
              star.mutate(
                { id: doc.id, starred: !doc.starred },
                { onError: (e) => toast.error(e.message) },
              )
            }
          >
            <StarIcon weight={doc.starred ? "fill" : "regular"} />
            {doc.starred ? "Remove from favourites" : "Add to favourites"}
          </DropdownMenuItem>
          {targets.length || filed ? (
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <FolderSimpleIcon /> Move to
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="scrollbar-thin max-h-72 w-56 overflow-y-auto">
                {filed ? (
                  <DropdownMenuItem onSelect={() => moveTo(null, "your library")}>
                    <FoldersIcon /> Library
                  </DropdownMenuItem>
                ) : null}
                {filed && targets.length ? <DropdownMenuSeparator /> : null}
                {targets.map((s) => (
                  <DropdownMenuItem key={s.id} onSelect={() => moveTo(s.id, s.name)}>
                    <FolderSimpleIcon className="text-primary" />
                    <span className="truncate">{s.name}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          ) : null}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={onNewVersion}>
            <FileArrowUpIcon /> Upload new version
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() =>
              openOriginal(doc.id, version.id).catch((e: Error) => toast.error(e.message))
            }
          >
            <ArrowSquareOutIcon /> Open original
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setDialog("rename")}>
            <PencilSimpleIcon /> Rename
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setDialog("delete")}>
            <TrashIcon /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DeleteDialog
        doc={doc}
        open={dialog === "delete"}
        onOpenChange={(o) => setDialog(o ? "delete" : null)}
        onDeleted={onDeleted}
      />
      <RenameDialog
        doc={doc}
        open={dialog === "rename"}
        onOpenChange={(o) => setDialog(o ? "rename" : null)}
      />
    </>
  );
}
