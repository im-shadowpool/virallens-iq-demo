"use client";

import {
  ArchiveIcon,
  DotsThreeIcon,
  PencilSimpleIcon,
  PushPinIcon,
  PushPinSlashIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { CONVERSATION_TITLE_MAX, type ConversationSummary } from "@viq/shared";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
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
import { Input } from "@/components/ui/input";
import { ConfirmModal, Modal, ModalBody, ModalFooter, ModalHeader } from "@/components/ui/modal";
import { SidebarMenuAction } from "@/components/ui/sidebar";
import { useDeleteConversation, useUpdateConversation } from "@/hooks/use-chat";

function RenameChatModal({
  chat,
  open,
  onOpenChange,
}: {
  chat: ConversationSummary;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const [title, setTitle] = useState(chat.title);
  const update = useUpdateConversation();
  const trimmed = title.trim();
  return (
    <Modal
      open={open}
      onOpenChange={(o) => {
        if (o) setTitle(chat.title);
        onOpenChange(o);
      }}
      size="sm"
    >
      <form
        className="contents"
        onSubmit={(e) => {
          e.preventDefault();
          if (!trimmed || trimmed === chat.title) return onOpenChange(false);
          update.mutate(
            { id: chat.id, title: trimmed },
            { onError: (err) => toast.error(err.message) },
          );
          onOpenChange(false);
        }}
      >
        <ModalHeader title="Rename chat" />
        <ModalBody>
          <label htmlFor="chat-title" className="sr-only">
            Chat name
          </label>
          <Input
            id="chat-title"
            value={title}
            maxLength={CONVERSATION_TITLE_MAX}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
            onFocus={(e) => e.currentTarget.select()}
          />
        </ModalBody>
        <ModalFooter className="pt-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={!trimmed}>
            Save
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}

/**
 * The ⋯ on a chat in the sidebar: pin, rename, archive, delete. Deleting the chat that's open
 * goes back to a new chat.
 */
export function ChatActions({
  chat,
  onAction,
}: {
  chat: ConversationSummary;
  onAction?: () => void;
}) {
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null);
  const update = useUpdateConversation();
  const del = useDeleteConversation();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const openId = pathname === "/app/ask" ? search.get("c") : null;
  const leaveIfOpen = () => {
    if (openId === chat.id) router.push("/app/ask");
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <SidebarMenuAction showOnHover aria-label={`Options for ${chat.title}`}>
            <DotsThreeIcon weight="bold" />
          </SidebarMenuAction>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="right" align="start" className="w-48">
          <DropdownMenuItem
            onSelect={() =>
              update.mutate(
                { id: chat.id, pinned: !chat.pinned },
                { onError: (e) => toast.error(e.message) },
              )
            }
          >
            {chat.pinned ? <PushPinSlashIcon /> : <PushPinIcon />}
            {chat.pinned ? "Unpin" : "Pin"}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setDialog("rename")}>
            <PencilSimpleIcon /> Rename
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => {
              onAction?.();
              update.mutate(
                { id: chat.id, archived: true },
                {
                  onSuccess: () =>
                    toast.success("Chat archived", {
                      description: "Find it in Settings › Data controls.",
                      action: {
                        label: "Undo",
                        onClick: () => update.mutate({ id: chat.id, archived: false }),
                      },
                    }),
                  onError: (e) => toast.error(e.message),
                },
              );
              leaveIfOpen();
            }}
          >
            <ArchiveIcon /> Archive
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setDialog("delete")}>
            <TrashIcon /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <RenameChatModal
        chat={chat}
        open={dialog === "rename"}
        onOpenChange={(o) => setDialog(o ? "rename" : null)}
      />
      <ConfirmModal
        open={dialog === "delete"}
        onOpenChange={(o) => setDialog(o ? "delete" : null)}
        title="Delete this chat?"
        description={`"${chat.title}" and its answers are erased. Your documents are not affected.`}
        confirmLabel="Delete chat"
        cancelLabel="Keep it"
        destructive
        busy={del.isPending}
        onConfirm={() =>
          del.mutate(chat.id, {
            onSuccess: () => {
              setDialog(null);
              toast.success("Chat deleted.");
              leaveIfOpen();
            },
            onError: (e) => toast.error(e.message),
          })
        }
      />
    </>
  );
}
