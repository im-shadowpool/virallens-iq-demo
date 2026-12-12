"use client";

import type { DocumentSummary } from "@viq/shared";
import { toast } from "sonner";
import { ConfirmModal } from "@/components/ui/modal";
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
    <ConfirmModal
      open={open}
      onOpenChange={onOpenChange}
      title={`Delete "${doc.title}"?`}
      description={`This permanently erases the file${
        doc.versionCount > 1 ? ` and all ${doc.versionCount} versions` : ""
      }, its text and search index, its notes, and any chat answers that quoted it. This can't be undone.`}
      confirmLabel="Delete permanently"
      cancelLabel="Keep it"
      destructive
      busy={del.isPending}
      onConfirm={() =>
        del.mutate(doc.id, {
          onSuccess: () => {
            toast.success(`Deleted "${doc.title}" and everything derived from it.`);
            onOpenChange(false);
            onDeleted?.();
          },
          onError: (error) => toast.error(error.message),
        })
      }
    />
  );
}
