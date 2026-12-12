"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal, ModalBody, ModalFooter, ModalHeader } from "@/components/ui/modal";
import { Spinner } from "@/components/ui/spinner";
import { useRenameDocument } from "@/hooks/use-documents";

export function RenameDialog({
  doc,
  open,
  onOpenChange,
}: {
  doc: { id: string; title: string };
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [title, setTitle] = useState(doc.title);
  const rename = useRenameDocument();
  return (
    <Modal
      open={open}
      size="sm"
      onOpenChange={(o) => {
        if (o) setTitle(doc.title);
        onOpenChange(o);
      }}
    >
      <form
        className="contents"
        onSubmit={(e) => {
          e.preventDefault();
          const next = title.trim();
          if (!next || next === doc.title) return onOpenChange(false);
          rename.mutate(
            { id: doc.id, title: next },
            {
              onSuccess: () => onOpenChange(false),
              onError: (error) => toast.error(error.message),
            },
          );
        }}
      >
        <ModalHeader
          title="Rename document"
          description="The name is only for you. The file itself isn't changed."
        />
        <ModalBody className="py-3">
          <label htmlFor="doc-title" className="sr-only">
            Name
          </label>
          <Input
            id="doc-title"
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
            onFocus={(e) => e.currentTarget.select()}
            autoFocus
          />
        </ModalBody>
        <ModalFooter className="pt-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={rename.isPending || !title.trim()}>
            {rename.isPending ? <Spinner /> : null} Save
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
