"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SettingsResponse, StorageUsage, UserSettings } from "@viq/shared";
import { api } from "@/lib/api";
import { chatKeys } from "./use-chat";

export const accountKeys = {
  settings: ["settings"] as const,
  storage: ["storage"] as const,
};

export function useSettings() {
  return useQuery({
    queryKey: accountKeys.settings,
    queryFn: () => api<SettingsResponse>("/api/account/settings"),
    staleTime: 60_000,
  });
}

/** Saves a partial change; the cache updates at once so toggles feel instant. */
export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<UserSettings>) =>
      api<SettingsResponse>("/api/account/settings", {
        method: "PATCH",
        body: JSON.stringify(patch),
      }),
    onMutate: async (patch) => {
      await qc.cancelQueries({ queryKey: accountKeys.settings });
      const before = qc.getQueryData<SettingsResponse>(accountKeys.settings);
      if (before)
        qc.setQueryData<SettingsResponse>(accountKeys.settings, {
          ...before,
          settings: { ...before.settings, ...patch },
        });
      return { before };
    },
    onError: (_e, _p, ctx) => {
      if (ctx?.before) qc.setQueryData(accountKeys.settings, ctx.before);
    },
    onSuccess: (data) => qc.setQueryData(accountKeys.settings, data),
  });
}

export function useStorage() {
  return useQuery({
    queryKey: accountKeys.storage,
    queryFn: () => api<StorageUsage>("/api/account/storage"),
    staleTime: 30_000,
  });
}

export function useDeleteAllChats() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<{ deleted: number }>("/api/chat/conversations", { method: "DELETE" }),
    onSuccess: () => {
      qc.setQueryData(chatKeys.list, []);
      qc.setQueryData(chatKeys.archived, []);
      qc.removeQueries({ queryKey: ["conversations"], type: "inactive" });
    },
  });
}
