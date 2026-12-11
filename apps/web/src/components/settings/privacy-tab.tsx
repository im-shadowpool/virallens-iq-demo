"use client";

import {
  ChatsCircleIcon,
  DatabaseIcon,
  EyeSlashIcon,
  GlobeHemisphereWestIcon,
} from "@phosphor-icons/react";
import { useState } from "react";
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
import { Button } from "@/components/ui/button";
import { useDeleteAllChats } from "@/hooks/use-account";
import { useConversations } from "@/hooks/use-chat";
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

export function PrivacyTab() {
  const chats = useConversations();
  const del = useDeleteAllChats();
  const [confirm, setConfirm] = useState(false);
  const count = chats.data?.length ?? 0;
  return (
    <div className="space-y-6">
      <SettingsSection title="How your data is handled">
        <ul className="grid gap-4 px-5 py-4">
          {FACTS.map((f) => (
            <li key={f.title} className="flex gap-3">
              <f.icon weight="duotone" className="mt-0.5 size-6 shrink-0 text-primary" />
              <span>
                <span className="block font-medium">{f.title}</span>
                <span className="block text-muted-foreground">{f.body}</span>
              </span>
            </li>
          ))}
        </ul>
      </SettingsSection>

      <SettingsSection title="Chat history">
        <SettingsRow
          label="Delete all chats"
          description={`Removes ${count === 1 ? "your 1 chat" : `all ${count} chats`} and their answers. Your documents, spaces and notes stay.`}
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

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete all {count} chats?</AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              Every question and answer is erased. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep them</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() =>
                del.mutate(undefined, {
                  onSuccess: (r) =>
                    toast.success(`Deleted ${r.deleted} ${r.deleted === 1 ? "chat" : "chats"}.`),
                  onError: (e) => toast.error(e.message),
                })
              }
            >
              Delete all
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
