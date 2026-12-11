"use client";

import { FilesIcon, TrashIcon, WarningCircleIcon } from "@phosphor-icons/react";
import type { ConversationScope, MessageView } from "@viq/shared";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useAsk, useConversation, useDeleteConversation } from "@/hooks/use-chat";
import { useDocuments } from "@/hooks/use-documents";
import { Composer, type ComposerHandle } from "./composer";
import { AssistantMessage, UserMessage } from "./message";
import { scopeLabel } from "./scope-picker";
import { SourcePanel } from "./source-panel";
import { Starter } from "./starter";
import { Thinking } from "./thinking";
import { type SourceSelection, selectionKey } from "./types";

function useWide() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1280px)");
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return wide;
}

export function AskView() {
  const params = useSearchParams();
  const router = useRouter();
  const urlId = params.get("c");
  const [conversationId, setConversationId] = useState<string | null>(urlId);
  const [scope, setScope] = useState<ConversationScope>(() => {
    const doc = params.get("doc");
    return doc ? { type: "documents", documentIds: [doc] } : { type: "all" };
  });
  const [selection, setSelection] = useState<SourceSelection | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const composer = useRef<ComposerHandle>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const wide = useWide();

  // Follow the URL when the user picks another chat in the sidebar (or "New chat").
  useEffect(() => {
    setConversationId(urlId);
    setSelection(null);
    if (!urlId) {
      const doc = params.get("doc");
      setScope(doc ? { type: "documents", documentIds: [doc] } : { type: "all" });
    }
  }, [urlId, params]);

  const docs = useDocuments();
  const convo = useConversation(conversationId);
  const { ask, pending, failure, clearFailure } = useAsk();
  const del = useDeleteConversation();

  // A question handed over from a document page (?q=) goes into the composer, not straight out.
  const prefill = params.get("q");
  useEffect(() => {
    if (prefill && !urlId) composer.current?.setText(prefill);
  }, [prefill, urlId]);

  const messages = convo.data?.messages ?? [];
  const activeScope = convo.data?.scope ?? scope;

  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll whenever the thread grows
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    bottom.current?.scrollIntoView({ block: "end", behavior: reduce ? "auto" : "smooth" });
  }, [messages.length, pending?.question, failure]);

  const submit = (question: string) => {
    void ask({
      conversationId,
      scope,
      question,
      onCreated: (id) => {
        setConversationId(id);
        // Shallow URL update so the chat is linkable without remounting this page.
        window.history.replaceState(null, "", `/app/ask?c=${id}`);
      },
    });
  };

  const questionBefore = (m: MessageView) => {
    const i = messages.findIndex((x) => x.id === m.id);
    for (let j = i - 1; j >= 0; j--) if (messages[j]?.role === "user") return messages[j]?.content;
    return undefined;
  };

  const activeKey = selectionKey(selection);
  const showStarter = !conversationId && !pending && !failure;
  const panel = selection ? (
    <SourcePanel selection={selection} onClose={() => setSelection(null)} />
  ) : null;
  const notFound = convo.error && "status" in convo.error && convo.error.status === 404;

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] min-h-0">
      <div className="flex min-w-0 flex-1 flex-col">
        {conversationId && convo.data ? (
          <div className="flex items-center gap-3 border-b px-4 py-2.5 md:px-6">
            <p className="min-w-0 flex-1 truncate font-medium">{convo.data.title}</p>
            <Badge variant="secondary" className="hidden shrink-0 gap-1.5 sm:inline-flex">
              <FilesIcon className="size-3.5" />
              {scopeLabel(activeScope, docs.data)}
            </Badge>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Delete this chat"
              onClick={() => setConfirmDelete(true)}
            >
              <TrashIcon />
            </Button>
          </div>
        ) : null}

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-6 md:px-6">
            {showStarter ? (
              docs.isPending ? (
                <div
                  className="space-y-4 py-16"
                  role="status"
                  aria-busy="true"
                  aria-label="Loading"
                >
                  <Skeleton className="h-10 w-2/3" />
                  <Skeleton className="h-5 w-full" />
                  <Skeleton className="h-24 w-full rounded-xl" />
                </div>
              ) : (
                <Starter
                  documents={docs.data ?? []}
                  scope={scope}
                  onScope={setScope}
                  onPick={(q) => composer.current?.setText(q)}
                />
              )
            ) : null}

            {conversationId && convo.isPending && !pending ? (
              <div className="space-y-6" role="status" aria-busy="true" aria-label="Loading chat">
                <Skeleton className="ml-auto h-10 w-1/2 rounded-2xl" />
                <Skeleton className="h-28 w-full rounded-2xl" />
              </div>
            ) : null}

            {notFound ? (
              <div className="grid place-items-center py-16 text-center">
                <WarningCircleIcon weight="duotone" className="size-10 text-muted-foreground" />
                <p className="mt-3 text-lg font-medium">This chat doesn't exist anymore</p>
                <Button className="mt-4" onClick={() => router.push("/app/ask")}>
                  Start a new chat
                </Button>
              </div>
            ) : convo.error && conversationId ? (
              <div
                role="alert"
                className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4"
              >
                <p>{convo.error.message}</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => convo.refetch()}
                >
                  Try again
                </Button>
              </div>
            ) : null}

            {messages.map((m) =>
              m.role === "user" ? (
                <UserMessage key={m.id} content={m.content} />
              ) : (
                <AssistantMessage
                  key={m.id}
                  message={m}
                  active={activeKey}
                  onSelect={setSelection}
                  onRetry={
                    m.outcome === "error" && !pending
                      ? () => {
                          const q = questionBefore(m);
                          if (q) submit(q);
                        }
                      : undefined
                  }
                />
              ),
            )}

            {pending ? (
              <>
                <UserMessage content={pending.question} />
                <Thinking stage={pending.stage} />
              </>
            ) : null}

            {failure ? (
              <div
                role="alert"
                className="flex flex-wrap items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4"
              >
                <WarningCircleIcon weight="fill" className="size-5 shrink-0 text-destructive" />
                <p className="min-w-0 flex-1">{failure.message}</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const q = failure.question;
                    clearFailure();
                    submit(q);
                  }}
                >
                  Try again
                </Button>
              </div>
            ) : null}
            <div ref={bottom} />
          </div>
        </div>

        <div className="border-t bg-background/80 px-4 py-3 backdrop-blur md:px-6">
          <div className="mx-auto w-full max-w-3xl">
            <Composer
              ref={composer}
              disabled={Boolean(pending) || Boolean(notFound)}
              onSubmit={submit}
              placeholder={
                conversationId
                  ? "Ask a follow-up"
                  : `Ask about ${scopeLabel(scope, docs.data).toLowerCase()}`
              }
            />
            <p className="mt-2 text-center text-xs text-subtle-foreground">
              Answers come only from your documents. Click a number to see the exact passage.
            </p>
          </div>
        </div>
      </div>

      {wide ? (
        selection ? (
          <aside className="w-[420px] shrink-0 border-l bg-card animate-in slide-in-from-right-4 fade-in-0 motion-reduce:animate-none">
            {panel}
          </aside>
        ) : null
      ) : (
        <Sheet open={Boolean(selection)} onOpenChange={(o) => !o && setSelection(null)}>
          <SheetContent
            side="right"
            className="gap-0 p-0 text-base data-[side=right]:w-full data-[side=right]:sm:max-w-md [&>button]:hidden"
          >
            <SheetTitle className="sr-only">Source passage</SheetTitle>
            {panel}
          </SheetContent>
        </Sheet>
      )}

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this chat?</AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              The questions and answers in it are erased. Your documents are not affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (!conversationId) return;
                del.mutate(conversationId, {
                  onSuccess: () => {
                    toast.success("Chat deleted.");
                    router.push("/app/ask");
                  },
                  onError: (e) => toast.error(e.message),
                });
              }}
            >
              Delete chat
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
