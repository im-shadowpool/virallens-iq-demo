"use client";

import {
  ArrowSquareOutIcon,
  ChatCircleTextIcon,
  DotsThreeIcon,
  FileArrowUpIcon,
  PencilSimpleIcon,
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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { openOriginal } from "@/hooks/use-documents";
import { DeleteDialog } from "./delete-dialog";
import { RenameDialog } from "./rename-dialog";

export function DocumentActions({
  doc,
  onNewVersion,
  onDeleted,
}: {
  doc: DocumentSummary;
  onNewVersion: () => void;
  onDeleted?: () => void;
}) {
  const [dialog, setDialog] = useState<"delete" | "rename" | null>(null);
  const version = doc.current ?? doc.latest;
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={`Actions for ${doc.title}`}>
            <DotsThreeIcon weight="bold" className="size-5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem asChild disabled={!doc.current}>
            <Link href={`/app/ask?doc=${doc.id}`}>
              <ChatCircleTextIcon /> Ask about this
            </Link>
          </DropdownMenuItem>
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
