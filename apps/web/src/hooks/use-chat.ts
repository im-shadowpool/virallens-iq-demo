"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AnswerMode,
  ChatStage,
  ConversationDetail,
  ConversationScope,
  ConversationSummary,
  LanguageCode,
  MessageView,
  SourcePassage,
  UpdateConversationInput,
} from "@viq/shared";
import { useCallback, useRef, useState } from "react";
import { ApiError, api } from "@/lib/api";
import { streamQuestion } from "@/lib/chat-stream";

export const chatKeys = {
  list: ["conversations"] as const,
  archived: ["conversations", "archived"] as const,
  detail: (id: string) => ["conversations", id] as const,
  source: (chunkId: string) => ["source", chunkId] as const,
};

export function useConversations() {
  return useQuery({
    queryKey: chatKeys.list,
    queryFn: () =>
      api<{ conversations: ConversationSummary[] }>("/api/chat/conversations").then(
        (r) => r.conversations,
      ),
  });
}

/** Settings › Data controls › Archived chats. */
export function useArchivedConversations(enabled = true) {
  return useQuery({
    queryKey: chatKeys.archived,
    queryFn: () =>
      api<{ conversations: ConversationSummary[] }>("/api/chat/conversations?archived=true").then(
        (r) => r.conversations,
      ),
    enabled,
  });
}

/** Same order as the server: pinned first, then most recently updated. */
const sidebarOrder = (a: ConversationSummary, b: ConversationSummary) =>
  Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt);

/**
 * Rename, pin or archive. The sidebar changes at once (optimistic) and rolls back if the server
 * says no.
 */
export function useUpdateConversation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...patch }: { id: string } & UpdateConversationInput) =>
      api<ConversationSummary>(`/api/chat/conversations/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      }),
    onMutate: async ({ id, ...patch }) => {
      await qc.cancelQueries({ queryKey: chatKeys.list, exact: true });
      const before = qc.getQueryData<ConversationSummary[]>(chatKeys.list);
      if (before) {
        const next = before
          .map((c) =>
            c.id === id
              ? {
                  ...c,
                  ...(patch.title ? { title: patch.title } : {}),
                  ...(patch.pinned !== undefined ? { pinned: patch.pinned } : {}),
                  ...(patch.archived ? { archived: true, pinned: false } : {}),
                }
              : c,
          )
          .filter((c) => !c.archived)
          .sort(sidebarOrder);
        qc.setQueryData(chatKeys.list, next);
      }
      return { before };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.before) qc.setQueryData(chatKeys.list, ctx.before);
    },
    onSuccess: (updated) => {
      qc.setQueryData<ConversationDetail>(chatKeys.detail(updated.id), (old) =>
        old ? { ...old, ...updated } : old,
      );
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: chatKeys.list, exact: true });
      void qc.invalidateQueries({ queryKey: chatKeys.archived });
      void qc.invalidateQueries({ queryKey: ["spaces"] });
    },
  });
}

export function useConversation(id: string | null) {
  return useQuery({
    queryKey: chatKeys.detail(id ?? "none"),
    queryFn: () => api<ConversationDetail>(`/api/chat/conversations/${id}`),
    enabled: Boolean(id),
  });
}

export function useSource(chunkId: string | null) {
  return useQuery({
    queryKey: chatKeys.source(chunkId ?? "none"),
    queryFn: () => api<SourcePassage>(`/api/chat/sources/${chunkId}`),
    enabled: Boolean(chunkId),
    staleTime: 60_000,
    retry: (count, error) => !(error instanceof ApiError && error.status === 404) && count < 2,
  });
}

export function useDeleteConversation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/api/chat/conversations/${id}`, { method: "DELETE" }),
    onSuccess: (_d, id) => {
      for (const key of [chatKeys.list, chatKeys.archived])
        qc.setQueryData<ConversationSummary[]>(key, (old) => old?.filter((c) => c.id !== id));
      qc.removeQueries({ queryKey: chatKeys.detail(id) });
      void qc.invalidateQueries({ queryKey: ["spaces"] });
    },
  });
}

/** A question on its way: the live stage, and the answer text so far once it is being written. */
export type Pending = { question: string; stage: ChatStage | null; draft: string };

/**
 * Sends a question (creating the conversation first if needed), tracks the live stage,
 * and writes the finished turn into the query cache.
 */
export function useAsk() {
  const qc = useQueryClient();
  const [pending, setPending] = useState<Pending | null>(null);
  const [failure, setFailure] = useState<{ question: string; message: string } | null>(null);
  /** Answers whose text was shown while it was written, so it shouldn't fade in again. */
  const [streamed, setStreamed] = useState<ReadonlySet<string>>(() => new Set());
  const busy = useRef(false);

  const ask = useCallback(
    async (opts: {
      conversationId: string | null;
      scope: ConversationScope;
      /** Start the chat inside this space (new chats only). */
      spaceId?: string | null;
      question: string;
      mode?: AnswerMode;
      language?: LanguageCode;
      onCreated?: (id: string) => void;
    }) => {
      if (busy.current) return;
      busy.current = true;
      setFailure(null);
      setPending({ question: opts.question, stage: null, draft: "" });
      try {
        let id = opts.conversationId;
        if (!id) {
          const created = await api<ConversationSummary>("/api/chat/conversations", {
            method: "POST",
            body: JSON.stringify(
              opts.spaceId ? { scope: opts.scope, spaceId: opts.spaceId } : { scope: opts.scope },
            ),
          });
          id = created.id;
          qc.setQueryData<ConversationDetail>(chatKeys.detail(id), { ...created, messages: [] });
          opts.onCreated?.(id);
        }
        const convoId = id;
        let finished = false;
        let drafted = false;
        await streamQuestion(
          convoId,
          opts.question,
          (event) => {
            if (event.type === "status")
              setPending((p) => ({
                question: opts.question,
                draft: p?.draft ?? "",
                stage: event.stage,
              }));
            if (event.type === "draft") {
              drafted = true;
              setPending((p) => ({
                question: opts.question,
                stage: p?.stage ?? "writing",
                draft: (p?.draft ?? "") + event.delta,
              }));
            }
            if (event.type === "draft_discarded") {
              drafted = false;
              setPending((p) => (p ? { ...p, draft: "" } : p));
            }
            if (event.type === "done") {
              finished = true;
              if (drafted && event.message.outcome === "answered") {
                const id = event.message.id;
                setStreamed((s) => new Set(s).add(id));
              }
              const userMsg: MessageView = {
                id: event.userMessageId,
                role: "user",
                content: opts.question,
                outcome: null,
                createdAt: event.message.createdAt,
                citations: [],
                closest: [],
                followUps: [],
                steps: null,
                visual: null,
                research: null,
                mode: opts.mode ?? "documents",
              };
              qc.setQueryData<ConversationDetail>(chatKeys.detail(convoId), (old) =>
                old ? { ...old, messages: [...old.messages, userMsg, event.message] } : old,
              );
              // Same render as the cache update, so the question never shows twice.
              setPending(null);
            }
            if (event.type === "error") {
              // The server saved this turn as an error message; show it from history.
              finished = true;
              void qc.invalidateQueries({ queryKey: chatKeys.detail(convoId) });
            }
          },
          { mode: opts.mode, language: opts.language },
        );
        if (!finished)
          setFailure({
            question: opts.question,
            message: "The answer was cut off. Please try again.",
          });
        void qc.invalidateQueries({ queryKey: chatKeys.list });
        if (opts.spaceId) void qc.invalidateQueries({ queryKey: ["spaces"] });
        // Server saved an error turn too; refresh so history matches.
        if (!finished) void qc.invalidateQueries({ queryKey: chatKeys.detail(convoId) });
      } catch (error) {
        setFailure({
          question: opts.question,
          message:
            error instanceof Error ? error.message : "Something went wrong. Please try again.",
        });
      } finally {
        busy.current = false;
        setPending(null);
      }
    },
    [qc],
  );

  return { ask, pending, failure, streamed, clearFailure: () => setFailure(null) };
}

/**
 * "Search the web instead" under an answer the documents couldn't give. The web part is added
 * to that same message.
 */
export function useSearchWeb(conversationId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ messageId, language }: { messageId: string; language?: LanguageCode }) =>
      api<MessageView>(`/api/chat/conversations/${conversationId}/messages/${messageId}/web`, {
        method: "POST",
        body: JSON.stringify(language ? { language } : {}),
      }),
    onSuccess: (updated) => {
      if (!conversationId) return;
      qc.setQueryData<ConversationDetail>(chatKeys.detail(conversationId), (old) =>
        old
          ? { ...old, messages: old.messages.map((m) => (m.id === updated.id ? updated : m)) }
          : old,
      );
    },
  });
}
