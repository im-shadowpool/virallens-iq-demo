"use client";

import type { DocumentSummary } from "@viq/shared";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Spinner } from "@/components/ui/spinner";
import { useDeleteDocument } from "@/hooks/use-documents";

export function DeleteDialog({
  doc,
  open,
  onOpenChange,
  onDeleted,
}: {
  doc: Pick<DocumentSummary, "id" | "title" | "versionCount">;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}) {
  const del = useDeleteDocument();
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete "{doc.title}"?</AlertDialogTitle>
          <AlertDialogDescription className="text-base">
            This permanently erases the file
            {doc.versionCount > 1 ? ` and all ${doc.versionCount} versions` : ""}, its text and
            search index, and the quoted passages in your past answers. This can't be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={del.isPending}>Keep it</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={del.isPending}
            onClick={(e) => {
              e.preventDefault();
              del.mutate(doc.id, {
                onSuccess: () => {
                  toast.success(`Deleted "${doc.title}" and everything derived from it.`);
                  onOpenChange(false);
                  onDeleted?.();
                },
                onError: (error) => toast.error(error.message),
              });
            }}
          >
            {del.isPending ? <Spinner /> : null}
            Delete permanently
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
