"use client";

import { FilesIcon, StackIcon, TrashIcon, WarningCircleIcon } from "@phosphor-icons/react";
import type { AnswerMode, ConversationScope, LanguageCode, MessageView } from "@viq/shared";
import Link from "next/link";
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
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useSettings, useUpdateSettings } from "@/hooks/use-account";
import { useAsk, useConversation, useDeleteConversation } from "@/hooks/use-chat";
import { useDocuments } from "@/hooks/use-documents";
import { useSpace } from "@/hooks/use-spaces";
import { PAGE_WIDTH } from "@/lib/layout";
import { cn } from "@/lib/utils";
import { LanguagePicker, ModePicker } from "./answer-options";
import { Composer, type ComposerHandle } from "./composer";
import { AssistantMessage, FollowUps, UserMessage } from "./message";
import { ScopePicker, scopeLabel } from "./scope-picker";
import { SourcePanel } from "./source-panel";
import { Starter } from "./starter";
import { LiveSteps } from "./thinking";
import { type SourceSelection, selectionKey } from "./types";

/** A question handed over from another screen (a space's suggestions) to send on arrival. */
export const AUTO_ASK_KEY = "viq:auto-ask";
const MODE_KEY = "viq:answer-mode";

/** Documents or research, remembered in this browser. */
function useAnswerMode() {
  const [mode, setMode] = useState<AnswerMode>("documents");
  useEffect(() => {
    if (localStorage.getItem(MODE_KEY) === "research") setMode("research");
  }, []);
  return [
    mode,
    (m: AnswerMode) => {
      setMode(m);
      localStorage.setItem(MODE_KEY, m);
    },
  ] as const;
}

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

const initialScope = (doc: string | null): ConversationScope =>
  doc ? { type: "documents", documentIds: [doc] } : { type: "all" };

export function AskView() {
  const params = useSearchParams();
  const router = useRouter();
  const urlId = params.get("c");
  const urlSpace = params.get("space");
  const [conversationId, setConversationId] = useState<string | null>(urlId);
  const [scope, setScope] = useState<ConversationScope>(() => initialScope(params.get("doc")));
  const [selection, setSelection] = useState<SourceSelection | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const composer = useRef<ComposerHandle>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const autoAsked = useRef(false);
  const wide = useWide();

  // Follow the URL when the user picks another chat in the sidebar (or "New chat").
  useEffect(() => {
    setConversationId(urlId);
    setSelection(null);
    if (!urlId) setScope(initialScope(params.get("doc")));
  }, [urlId, params]);

  const docs = useDocuments();
  const convo = useConversation(conversationId);
  const spaceId = convo.data?.spaceId ?? (conversationId ? null : urlSpace);
  const space = useSpace(spaceId);
  const { ask, pending, failure, clearFailure } = useAsk();
  const settings = useSettings();
  const saveSettings = useUpdateSettings();
  const [mode, setMode] = useAnswerMode();
  const researchAvailable = settings.data?.capabilities.webResearch ?? false;
  const effectiveMode: AnswerMode =
    mode === "research" && researchAvailable ? "research" : "documents";
  const language: LanguageCode = settings.data?.settings.language ?? "en";
  const del = useDeleteConversation();

  const messages = convo.data?.messages ?? [];
  const activeScope = convo.data?.scope ?? scope;

  const submit = (question: string) => {
    void ask({
      conversationId,
      scope,
      spaceId: conversationId ? null : urlSpace,
      question,
      mode: effectiveMode,
      language,
      onCreated: (id) => {
        setConversationId(id);
        // Shallow URL update so the chat is linkable without remounting this page.
        window.history.replaceState(null, "", `/app/ask?c=${id}`);
      },
    });
  };

  // A question handed over from a document page (?q=) goes into the box, not straight out.
  const prefill = params.get("q");
  useEffect(() => {
    if (prefill && !urlId) composer.current?.setText(prefill);
  }, [prefill, urlId]);

  // A suggestion clicked on a space page is sent as soon as we arrive (same tab only).
  // biome-ignore lint/correctness/useExhaustiveDependencies: run once per arrival
  useEffect(() => {
    if (urlId || autoAsked.current) return;
    const raw = sessionStorage.getItem(AUTO_ASK_KEY);
    if (!raw) return;
    sessionStorage.removeItem(AUTO_ASK_KEY);
    try {
      const handoff = JSON.parse(raw) as { question?: string; spaceId?: string | null };
      if (handoff.question && (handoff.spaceId ?? null) === urlSpace) {
        autoAsked.current = true;
        submit(handoff.question);
      }
    } catch {
      // ignore a malformed handoff
    }
  }, [urlId, urlSpace]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll whenever the thread grows
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    bottom.current?.scrollIntoView({ block: "end", behavior: reduce ? "auto" : "smooth" });
  }, [messages.length, pending?.question, failure]);

  const questionBefore = (m: MessageView) => {
    const i = messages.findIndex((x) => x.id === m.id);
    for (let j = i - 1; j >= 0; j--) if (messages[j]?.role === "user") return messages[j]?.content;
    return undefined;
  };

  const activeKey = selectionKey(selection);
  const isNew = !conversationId && !pending && !failure;
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
  const panel = selection ? (
    <SourcePanel selection={selection} onClose={() => setSelection(null)} />
  ) : null;
  const notFound = convo.error && "status" in convo.error && convo.error.status === 404;

  const spaceName = space.data?.name;
  const tools = spaceId ? (
    <span className="inline-flex max-w-full items-center gap-2 px-3 text-muted-foreground">
      <StackIcon className="size-4 shrink-0" />
      <span className="truncate">{spaceName ?? "Space"}</span>
    </span>
  ) : isNew ? (
    <ScopePicker scope={scope} onChange={setScope} documents={docs.data ?? []} />
  ) : (
    <span className="inline-flex max-w-full items-center gap-2 px-3 text-muted-foreground">
      <FilesIcon className="size-4 shrink-0" />
      <span className="truncate">{scopeLabel(activeScope, docs.data)}</span>
    </span>
  );

  const box = (
    <Composer
      ref={composer}
      autoFocus={isNew}
      tools={tools}
      options={
        <>
          <LanguagePicker
            language={language}
            disabled={settings.isPending}
            onChange={(l) =>
              saveSettings.mutate(
                { language: l },
                { onError: () => toast.error("Couldn't change the language. Try again.") },
              )
            }
          />
          <ModePicker
            mode={effectiveMode}
            onChange={setMode}
            researchAvailable={researchAvailable}
          />
        </>
      }
      disabled={Boolean(pending) || Boolean(notFound)}
      onSubmit={submit}
      placeholder={
        conversationId
          ? "Ask a follow-up"
          : spaceName
            ? `Ask about ${spaceName}`
            : `Ask about ${scopeLabel(scope, docs.data).toLowerCase()}`
      }
    />
  );

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] min-h-0">
      <div className="flex min-w-0 flex-1 flex-col">
        {conversationId && convo.data ? (
          <div className={cn(PAGE_WIDTH, "flex items-center gap-2 py-2.5")}>
            <p className="min-w-0 flex-1 truncate font-medium">{convo.data.title}</p>
            {spaceId && spaceName ? (
              <Button asChild variant="ghost" size="sm" className="hidden text-base sm:inline-flex">
                <Link href={`/app/spaces?id=${spaceId}`}>
                  <StackIcon /> {spaceName}
                </Link>
              </Button>
            ) : null}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Delete this chat"
                  onClick={() => setConfirmDelete(true)}
                >
                  <TrashIcon />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Delete chat</TooltipContent>
            </Tooltip>
          </div>
        ) : null}

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className={cn(PAGE_WIDTH, "flex min-h-full flex-col")}>
            {isNew ? (
              docs.isPending || (urlSpace && space.isPending) ? (
                <div
                  className="space-y-6 py-20"
                  role="status"
                  aria-busy="true"
                  aria-label="Loading"
                >
                  <Skeleton className="mx-auto h-10 w-2/3" />
                  <Skeleton className="h-28 w-full rounded-[22px]" />
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {[0, 1, 2, 3].map((i) => (
                      <Skeleton key={i} className="h-16 rounded-2xl" />
                    ))}
                  </div>
                </div>
              ) : docs.error ? (
                <div
                  role="alert"
                  className="my-16 rounded-2xl border border-destructive/30 bg-destructive/5 p-4"
                >
                  <p>{docs.error.message}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() => docs.refetch()}
                  >
                    Try again
                  </Button>
                </div>
              ) : (
                <Starter
                  documents={docs.data ?? []}
                  scope={scope}
                  onScope={setScope}
                  onPick={submit}
                  composer={box}
                  space={urlSpace ? space.data : null}
                />
              )
            ) : (
              <div className="space-y-8 py-6">
                {conversationId && convo.isPending && !pending ? (
                  <div
                    className="space-y-6"
                    role="status"
                    aria-busy="true"
                    aria-label="Loading chat"
                  >
                    <Skeleton className="ml-auto h-10 w-1/2 rounded-3xl" />
                    <Skeleton className="h-5 w-40" />
                    <Skeleton className="h-24 w-full rounded-2xl" />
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
                      followUps={
                        m.id === lastAssistant?.id && !pending ? (
                          <FollowUps questions={m.followUps} onPick={submit} />
                        ) : null
                      }
                    />
                  ),
                )}

                {pending ? (
                  <>
                    <UserMessage content={pending.question} />
                    <LiveSteps stage={pending.stage} research={effectiveMode === "research"} />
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
            )}
          </div>
        </div>

        {!isNew ? (
          <div className="relative">
            <div className="pointer-events-none absolute inset-x-0 -top-8 h-8 bg-gradient-to-t from-background to-transparent" />
            <div className={cn(PAGE_WIDTH, "pb-3")}>
              {box}
              <p className="mt-2 text-center text-sm text-subtle-foreground">
                {effectiveMode === "research"
                  ? "Research mode: the checked answer comes from your documents; web findings are shown separately."
                  : "Answers come only from your documents, and every quote is checked against them."}
              </p>
            </div>
          </div>
        ) : null}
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
                    router.push(spaceId ? `/app/spaces?id=${spaceId}` : "/app/ask");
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
