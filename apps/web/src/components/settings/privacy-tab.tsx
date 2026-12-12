"use client";

import {
  ArchiveIcon,
  ArrowCounterClockwiseIcon,
  ChatsCircleIcon,
  DatabaseIcon,
  EyeSlashIcon,
  GlobeHemisphereWestIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import type { ConversationSummary } from "@viq/shared";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { useShell } from "@/components/app/shell-context";
import { timeAgo } from "@/components/library/format";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useDeleteAllChats } from "@/hooks/use-account";
import {
  useArchivedConversations,
  useConversations,
  useDeleteConversation,
  useUpdateConversation,
} from "@/hooks/use-chat";
import { SettingsRow, SettingsSection } from "./section";

const FACTS = [
  {
    icon: DatabaseIcon,
    title: "Your files stay yours",
    body: "Every row in our database carries your account id, and the database itself refuses to show it to anyone else (row-level security), on top of the app's own checks.",
  },
  {
    icon: EyeSlashIcon,
    title: "No document text in our logs",
    body: "We log ids, sizes and timings, never what your documents or questions say.",
  },
  {
    icon: GlobeHemisphereWestIcon,
    title: "What goes to the AI service",
    body: "To answer, OpenAI receives your question and the few passages needed. Scanned pages go to it for reading (OCR). In Research mode only your question is searched on the web. This preview's OpenAI project shares data with OpenAI, so please don't upload anything confidential.",
  },
];

function ArchivedRow({ chat }: { chat: ConversationSummary }) {
  const update = useUpdateConversation();
  const del = useDeleteConversation();
  const { closeSettings } = useShell();
  const [confirm, setConfirm] = useState(false);
  return (
    <li className="flex items-center gap-2 py-2.5">
      <Link
        href={`/app/ask?c=${chat.id}`}
        onClick={closeSettings}
        className="min-w-0 flex-1 rounded-md underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span className="block truncate">{chat.title}</span>
        <span className="block text-sm text-muted-foreground">{timeAgo(chat.updatedAt)}</span>
      </Link>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Restore ${chat.title}`}
            disabled={update.isPending}
            onClick={() =>
              update.mutate(
                { id: chat.id, archived: false },
                {
                  onSuccess: () => toast.success("Chat restored to the sidebar."),
                  onError: (e) => toast.error(e.message),
                },
              )
            }
          >
            <ArrowCounterClockwiseIcon />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Restore</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Delete ${chat.title}`}
            onClick={() => setConfirm(true)}
          >
            <TrashIcon />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Delete</TooltipContent>
      </Tooltip>
      <ConfirmModal
        open={confirm}
        onOpenChange={setConfirm}
        title="Delete this chat?"
        description={`"${chat.title}" and its answers are erased.`}
        confirmLabel="Delete chat"
        cancelLabel="Keep it"
        destructive
        busy={del.isPending}
        onConfirm={() =>
          del.mutate(chat.id, {
            onSuccess: () => setConfirm(false),
            onError: (e) => toast.error(e.message),
          })
        }
      />
    </li>
  );
}

function ArchivedChats() {
  const archived = useArchivedConversations();
  return (
    <SettingsSection
      title="Archived chats"
      description="Archived chats leave the sidebar but keep their answers. Restore one to bring it back."
    >
      {archived.isPending ? (
        <div
          className="space-y-3 py-4"
          role="status"
          aria-busy="true"
          aria-label="Loading archived chats"
        >
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-5 w-1/2" />
        </div>
      ) : archived.error ? (
        <div className="flex items-center justify-between gap-3 py-4">
          <p className="text-muted-foreground">Archived chats didn't load.</p>
          <Button variant="outline" size="sm" onClick={() => archived.refetch()}>
            Try again
          </Button>
        </div>
      ) : archived.data.length ? (
        <ul className="scrollbar-thin max-h-72 divide-y overflow-y-auto pr-1">
          {archived.data.map((c) => (
            <ArchivedRow key={c.id} chat={c} />
          ))}
        </ul>
      ) : (
        <p className="flex items-center gap-2 py-4 text-muted-foreground">
          <ArchiveIcon className="size-4 shrink-0" /> Nothing archived. Use ⋯ on a chat in the
          sidebar to archive it.
        </p>
      )}
    </SettingsSection>
  );
}

/** Settings › Data controls: archived chats, deleting chat history, and how data is handled. */
export function DataTab() {
  const chats = useConversations();
  const archived = useArchivedConversations();
  const del = useDeleteAllChats();
  const [confirm, setConfirm] = useState(false);
  const count = (chats.data?.length ?? 0) + (archived.data?.length ?? 0);
  return (
    <div className="space-y-8">
      <ArchivedChats />

      <SettingsSection title="Chat history">
        <SettingsRow
          label="Delete all chats"
          description={`Removes ${count === 1 ? "your 1 chat" : `all ${count} chats`}, archived ones too. Your documents, spaces and notes stay.`}
        >
          <Button
            variant="outline"
            disabled={!count || del.isPending}
            onClick={() => setConfirm(true)}
          >
            <ChatsCircleIcon /> Delete all chats
          </Button>
        </SettingsRow>
      </SettingsSection>

      <SettingsSection title="How your data is handled">
        <ul className="grid gap-3.5 py-3.5">
          {FACTS.map((f) => (
            <li key={f.title} className="flex gap-3">
              <f.icon weight="duotone" className="mt-0.5 size-5 shrink-0 text-primary" />
              <span>
                <span className="block">{f.title}</span>
                <span className="block text-sm text-muted-foreground">{f.body}</span>
              </span>
            </li>
          ))}
        </ul>
      </SettingsSection>

      <ConfirmModal
        open={confirm}
        onOpenChange={setConfirm}
        title={`Delete all ${count} chats?`}
        description="Every question and answer is erased, archived chats included. This can't be undone."
        confirmLabel="Delete all"
        cancelLabel="Keep them"
        destructive
        busy={del.isPending}
        onConfirm={() =>
          del.mutate(undefined, {
            onSuccess: (r) => {
              setConfirm(false);
              toast.success(`Deleted ${r.deleted} ${r.deleted === 1 ? "chat" : "chats"}.`);
            },
            onError: (e) => toast.error(e.message),
          })
        }
      />
    </div>
  );
}
