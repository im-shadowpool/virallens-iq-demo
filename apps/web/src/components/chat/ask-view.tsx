"use client";

import { FilesIcon, FolderSimpleIcon, WarningCircleIcon } from "@phosphor-icons/react";
import {
  type AnswerMode,
  type ConversationScope,
  type LanguageCode,
  type MessageView,
  tidyParagraphs,
} from "@viq/shared";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { usePageTitle } from "@/components/app/shell-context";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useSettings, useUpdateSettings } from "@/hooks/use-account";
import { useAnswerMode } from "@/hooks/use-answer-mode";
import { useAsk, useConversation, useConversations, useSearchWeb } from "@/hooks/use-chat";
import { useDocuments } from "@/hooks/use-documents";
import { useSpace } from "@/hooks/use-spaces";
import { PAGE_WIDTH } from "@/lib/layout";
import { cn } from "@/lib/utils";
import { LanguagePicker, ModePicker } from "./answer-options";
import { Composer, type ComposerHandle } from "./composer";
import { AssistantMessage, FollowUps, UserMessage } from "./message";
import { RichText } from "./rich-text";
import { ScopePicker, scopeLabel } from "./scope-picker";
import { SourcePanel } from "./source-panel";
import { Starter, SuggestionChips, useStarterSuggestions } from "./starter";
import { LiveSteps } from "./thinking";
import { type SourceSelection, selectionKey } from "./types";

/** A question handed over from another screen (a space's suggestions) to send on arrival. */
export const AUTO_ASK_KEY = "viq:auto-ask";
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

const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const initialScope = (doc: string | null): ConversationScope =>
  doc ? { type: "documents", documentIds: [doc] } : { type: "all" };

function ErrorNote({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 rise"
    >
      <WarningCircleIcon weight="fill" className="size-5 shrink-0 text-destructive" />
      <p className="min-w-0 flex-1">{message}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

export function AskView() {
  const params = useSearchParams();
  const router = useRouter();
  const urlId = params.get("c");
  const urlSpace = params.get("space");
  const [conversationId, setConversationId] = useState<string | null>(urlId);
  const [scope, setScope] = useState<ConversationScope>(() => initialScope(params.get("doc")));
  const [selection, setSelection] = useState<SourceSelection | null>(null);
  const composer = useRef<ComposerHandle>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const lastQuestion = useRef<HTMLDivElement>(null);
  const pendingBubble = useRef<HTMLDivElement>(null);
  const autoAsked = useRef(false);
  /** Where the box was when the question was sent, for the rise animation. Used once. */
  const [launch, setLaunch] = useState<DOMRect | null>(null);
  /** Messages that were already here when the chat opened; anything else is fresh. */
  const [known, setKnown] = useState<Set<string> | null>(null);
  const wide = useWide();

  // Follow the URL when the user picks another chat in the sidebar (or "New chat").
  useEffect(() => {
    setConversationId(urlId);
    setSelection(null);
    setKnown(null);
    if (!urlId) setScope(initialScope(params.get("doc")));
  }, [urlId, params]);

  const docs = useDocuments();
  const chats = useConversations();
  const convo = useConversation(conversationId);
  const spaceId = convo.data?.spaceId ?? (conversationId ? null : urlSpace);
  const space = useSpace(spaceId);
  const { ask, pending, failure, streamed, clearFailure } = useAsk();
  const searchWeb = useSearchWeb(conversationId);
  const settings = useSettings();
  const saveSettings = useUpdateSettings();
  const [mode, setMode] = useAnswerMode();
  const researchAvailable = settings.data?.capabilities.webResearch ?? false;
  const effectiveMode: AnswerMode =
    mode === "research" && researchAvailable ? "research" : "documents";
  const language: LanguageCode = settings.data?.settings.language ?? "en";

  const messages = convo.data?.messages ?? [];
  const activeScope = convo.data?.scope ?? scope;
  useEffect(() => {
    if (convo.data && known === null) setKnown(new Set(convo.data.messages.map((m) => m.id)));
  }, [convo.data, known]);

  // The sidebar list has the server's title (set after the first answer) and renames.
  const title = conversationId
    ? (chats.data?.find((c) => c.id === conversationId)?.title ?? convo.data?.title ?? null)
    : "New chat";
  usePageTitle(title);

  const submit = (question: string, from: DOMRect | null = null) => {
    setLaunch(from);
    void ask({
      conversationId,
      scope,
      spaceId: conversationId ? null : urlSpace,
      question,
      mode: effectiveMode,
      language,
      onCreated: (id) => {
        setKnown(new Set());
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

  // Scrolling: jump to the end when a chat opens; when a question is sent, bring it into view
  // at once (so its rise animation lands where it stays); when the answer arrives, glide so the
  // question sits at the top and the answer reads down from it.
  const opened = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (!convo.data || opened.current === convo.data.id) return;
    opened.current = convo.data.id;
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [convo.data]);
  const pendingQuestion = pending?.question;
  useLayoutEffect(() => {
    if (!pendingQuestion) return;
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [pendingQuestion]);
  // Once the answer starts arriving, lift the question to the top so the answer reads down from it.
  const drafting = Boolean(pending?.draft);
  useEffect(() => {
    if (drafting)
      pendingBubble.current?.scrollIntoView({
        block: "start",
        behavior: reduce() ? "auto" : "smooth",
      });
  }, [drafting]);
  const answered = messages.length;
  // biome-ignore lint/correctness/useExhaustiveDependencies: run when a turn is added
  useEffect(() => {
    if (pending || !known || !lastQuestion.current) return;
    const latest = messages.at(-1);
    if (latest && !known.has(latest.id)) {
      lastQuestion.current.scrollIntoView({
        block: "start",
        behavior: reduce() ? "auto" : "smooth",
      });
    }
  }, [answered]);
  useEffect(() => {
    if (failure) scroller.current?.scrollTo({ top: 1e9, behavior: reduce() ? "auto" : "smooth" });
  }, [failure]);

  const questionBefore = (m: MessageView) => {
    const i = messages.findIndex((x) => x.id === m.id);
    for (let j = i - 1; j >= 0; j--) if (messages[j]?.role === "user") return messages[j]?.content;
    return undefined;
  };

  const activeKey = selectionKey(selection);
  const isNew = !conversationId && !pending && !failure;
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
  const lastUserId = [...messages].reverse().find((m) => m.role === "user")?.id;
  const panel = selection ? (
    <SourcePanel selection={selection} onClose={() => setSelection(null)} />
  ) : null;
  const notFound = convo.error && "status" in convo.error && convo.error.status === 404;
  const noDocuments = docs.isSuccess && !docs.data.length && !spaceId;

  const spaceName = space.data?.name;
  const suggestions = useStarterSuggestions({
    documents: docs.data ?? [],
    scope,
    space: urlSpace ? space.data : null,
  });

  const tools = spaceId ? (
    <span className="inline-flex max-w-full items-center gap-2 px-3 text-muted-foreground">
      <FolderSimpleIcon className="size-4 shrink-0 text-primary" />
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

  return (
    <div className="flex h-[calc(100dvh-3rem)] min-h-0 md:h-dvh">
      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* The chat's name, where a page header would be. Phones show it in the top bar. */}
        {conversationId ? (
          <header className="absolute inset-x-0 top-0 z-20 hidden h-14 items-center gap-2 bg-gradient-to-b from-background via-background/90 to-transparent px-5 md:flex">
            {title ? (
              <p className="min-w-0 truncate font-medium rise">{title}</p>
            ) : (
              <Skeleton className="h-5 w-48" />
            )}
            {spaceId && spaceName ? (
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="shrink-0 gap-1.5 rounded-full text-base text-muted-foreground"
              >
                <Link href={`/app?space=${spaceId}`}>
                  <FolderSimpleIcon className="text-primary" /> {spaceName}
                </Link>
              </Button>
            ) : null}
          </header>
        ) : null}

        <div ref={scroller} className="scrollbar-thin min-h-0 flex-1 overflow-y-auto">
          <div className={cn(PAGE_WIDTH, "flex min-h-full flex-col")}>
            {isNew ? (
              docs.isPending || (urlSpace && space.isPending) ? (
                <div
                  className="flex flex-1 flex-col justify-center gap-6 py-16"
                  role="status"
                  aria-busy="true"
                  aria-label="Loading"
                >
                  <Skeleton className="mx-auto h-10 w-2/3" />
                  <Skeleton className="mx-auto h-5 w-1/2" />
                  <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {[0, 1, 2].map((i) => (
                      <Skeleton key={i} className="h-16 rounded-2xl" />
                    ))}
                  </div>
                </div>
              ) : docs.error ? (
                <div className="my-16">
                  <ErrorNote message={docs.error.message} onRetry={() => docs.refetch()} />
                </div>
              ) : (
                <Starter
                  documents={docs.data ?? []}
                  scope={scope}
                  onScope={setScope}
                  space={urlSpace ? space.data : null}
                />
              )
            ) : (
              <div className="space-y-8 pt-16 pb-10 md:pt-20">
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
                    <Skeleton className="ml-auto h-10 w-1/3 rounded-3xl" />
                    <Skeleton className="h-16 w-full rounded-2xl" />
                  </div>
                ) : null}

                {notFound ? (
                  <div className="grid place-items-center py-16 text-center rise">
                    <WarningCircleIcon weight="duotone" className="size-10 text-muted-foreground" />
                    <p className="mt-3 text-lg font-medium">This chat doesn't exist anymore</p>
                    <Button className="mt-4" onClick={() => router.push("/app/ask")}>
                      Start a new chat
                    </Button>
                  </div>
                ) : convo.error && conversationId ? (
                  <ErrorNote message={convo.error.message} onRetry={() => convo.refetch()} />
                ) : null}

                {convo.data ? (
                  <div className="space-y-8 rise">
                    {messages.map((m) =>
                      m.role === "user" ? (
                        <div
                          key={m.id}
                          ref={m.id === lastUserId && !pending ? lastQuestion : undefined}
                          className="scroll-mt-16 md:scroll-mt-20"
                        >
                          <UserMessage content={m.content} />
                        </div>
                      ) : (
                        <AssistantMessage
                          key={m.id}
                          message={m}
                          fresh={Boolean(known && !known.has(m.id))}
                          streamed={streamed.has(m.id)}
                          onSearchWeb={
                            researchAvailable &&
                            m.outcome === "abstained" &&
                            m.mode === "documents" &&
                            !pending
                              ? () =>
                                  searchWeb.mutate(
                                    { messageId: m.id, language },
                                    { onError: (e) => toast.error(e.message) },
                                  )
                              : undefined
                          }
                          searchingWeb={
                            searchWeb.isPending && searchWeb.variables?.messageId === m.id
                          }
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
                              <FollowUps questions={m.followUps} onPick={(q) => submit(q)} />
                            ) : null
                          }
                        />
                      ),
                    )}
                  </div>
                ) : null}

                {pending ? (
                  <>
                    <div ref={pendingBubble} className="scroll-mt-16 md:scroll-mt-20">
                      <UserMessage content={pending.question} from={launch} />
                    </div>
                    <div>
                      <LiveSteps stage={pending.stage} research={effectiveMode === "research"} />
                      {pending.draft ? (
                        <div className="mt-2 leading-7">
                          <RichText
                            draft
                            text={tidyParagraphs(pending.draft)}
                            citations={[]}
                            activeMarker={null}
                            onCite={() => undefined}
                          />
                        </div>
                      ) : null}
                    </div>
                  </>
                ) : null}

                {failure ? (
                  <ErrorNote
                    message={failure.message}
                    onRetry={() => {
                      const q = failure.question;
                      clearFailure();
                      submit(q);
                    }}
                  />
                ) : null}
              </div>
            )}
          </div>
        </div>

        {/* The question box stays docked here for new and ongoing chats alike. */}
        <div className="relative shrink-0">
          <div className="pointer-events-none absolute inset-x-0 -top-10 h-10 bg-gradient-to-t from-background to-transparent" />
          <div className={cn(PAGE_WIDTH, "pb-3")}>
            {isNew && !noDocuments ? (
              <SuggestionChips
                items={suggestions.items}
                loading={suggestions.loading}
                onPick={(q) => submit(q)}
              />
            ) : null}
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
              disabled={Boolean(pending) || Boolean(notFound) || noDocuments}
              onSubmit={submit}
              placeholder={
                noDocuments
                  ? "Add a document to your library to start asking"
                  : conversationId
                    ? "Ask a follow-up"
                    : spaceName
                      ? `Ask about ${spaceName}`
                      : `Ask about ${scopeLabel(scope, docs.data).toLowerCase()}`
              }
            />
            <p className="mt-2 text-center text-sm text-subtle-foreground">
              {effectiveMode === "research"
                ? "Research mode: the checked answer comes from your documents; web findings are shown separately."
                : "Answers come only from your documents, and every quote is checked against them."}
            </p>
          </div>
        </div>
      </div>

      {wide ? (
        selection ? (
          <aside className="w-[420px] shrink-0 border-l bg-card animate-in slide-in-from-right-4 fade-in-0 duration-300 ease-out-expo motion-reduce:animate-none">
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
    </div>
  );
}
