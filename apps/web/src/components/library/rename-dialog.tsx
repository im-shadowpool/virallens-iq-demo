"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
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
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (o) setTitle(doc.title);
        onOpenChange(o);
      }}
    >
      <DialogContent>
        <form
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
          <DialogHeader>
            <DialogTitle>Rename document</DialogTitle>
            <DialogDescription>
              The name is only for you. The file itself isn't changed.
            </DialogDescription>
          </DialogHeader>
          <Field className="my-5">
            <FieldLabel htmlFor="doc-title">Name</FieldLabel>
            <Input
              id="doc-title"
              value={title}
              maxLength={200}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={rename.isPending || !title.trim()}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
