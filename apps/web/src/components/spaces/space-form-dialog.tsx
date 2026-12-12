"use client";

import { FolderSimplePlusIcon } from "@phosphor-icons/react";
import { SPACE_INSTRUCTIONS_MAX, SPACE_NAME_MAX, type SpaceSummary } from "@viq/shared";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Modal, ModalBody, ModalFooter, ModalHeader } from "@/components/ui/modal";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useCreateSpace, useUpdateSpace } from "@/hooks/use-spaces";

const EXAMPLE =
  "e.g. I'm a tenant. Focus on money and deadlines, and say which section an answer comes from.";

/** Create a space, or edit one when `space` is given. */
export function SpaceFormDialog({
  open,
  onOpenChange,
  space,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  space?: Pick<SpaceSummary, "id" | "name" | "instructions">;
}) {
  const router = useRouter();
  const [name, setName] = useState(space?.name ?? "");
  const [instructions, setInstructions] = useState(space?.instructions ?? "");
  const create = useCreateSpace();
  const update = useUpdateSpace(space?.id ?? "");
  const busy = create.isPending || update.isPending;

  return (
    <Modal
      open={open}
      dismissible={!busy}
      onOpenChange={(o) => {
        if (o) {
          setName(space?.name ?? "");
          setInstructions(space?.instructions ?? "");
        }
        onOpenChange(o);
      }}
    >
      <form
        className="contents"
        onSubmit={(e) => {
          e.preventDefault();
          const input = { name: name.trim(), instructions: instructions.trim() };
          if (!input.name) return;
          if (space) {
            update.mutate(input, {
              onSuccess: () => {
                toast.success("Space saved.");
                onOpenChange(false);
              },
              onError: (error) => toast.error(error.message),
            });
          } else {
            create.mutate(input, {
              onSuccess: (created) => {
                onOpenChange(false);
                router.push(`/app?space=${created.id}`);
              },
              onError: (error) => toast.error(error.message),
            });
          }
        }}
      >
        <ModalHeader
          icon={<FolderSimplePlusIcon weight="duotone" className="size-5" />}
          title={space ? "Edit space" : "New space"}
          description="A space is a folder in your library. Chats in it search only its documents and follow its instructions."
        />
        <ModalBody className="space-y-5 py-3">
          <Field>
            <FieldLabel htmlFor="space-name">Name</FieldLabel>
            <Input
              id="space-name"
              value={name}
              maxLength={SPACE_NAME_MAX}
              placeholder="e.g. My apartment"
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="space-instructions">Instructions (optional)</FieldLabel>
            <Textarea
              id="space-instructions"
              value={instructions}
              maxLength={SPACE_INSTRUCTIONS_MAX}
              rows={4}
              placeholder={EXAMPLE}
              onChange={(e) => setInstructions(e.target.value)}
              className="text-base"
            />
            <FieldDescription>
              What to focus on and how to answer. Answers still come only from the documents, with
              every quote checked.
            </FieldDescription>
          </Field>
        </ModalBody>
        <ModalFooter className="pt-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy || !name.trim()}>
            {busy ? <Spinner /> : null}
            {space ? "Save" : "Create space"}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
