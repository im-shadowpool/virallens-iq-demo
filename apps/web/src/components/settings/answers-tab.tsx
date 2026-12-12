"use client";

import {
  type AnswerLength,
  type AnswerMode,
  LANGUAGES,
  type LanguageCode,
  PERSONAL_INSTRUCTIONS_MAX,
  type UserSettings,
} from "@viq/shared";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { LENGTHS } from "@/components/chat/answer-options";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useSettings, useUpdateSettings } from "@/hooks/use-account";
import { useAnswerMode } from "@/hooks/use-answer-mode";
import { SettingsRow, SettingsSection } from "./section";
import { type SettingOption, SettingSelect } from "./setting-select";

const LENGTH_OPTIONS: SettingOption<AnswerLength>[] = LENGTHS.map((l) => ({
  value: l.value,
  label: l.label,
  description: l.description,
}));

const LANGUAGE_OPTIONS: SettingOption<LanguageCode>[] = LANGUAGES.map((l) => ({
  value: l.code,
  label: l.native,
  description: l.code === "en" ? undefined : l.name,
  lang: l.code,
}));

function Instructions({ value }: { value: string }) {
  const save = useUpdateSettings();
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const changed = text.trim() !== value;
  return (
    <form
      className="space-y-2.5 py-3.5"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(
          { personalInstructions: text.trim() },
          {
            onSuccess: () => toast.success("Instructions saved. They apply to your next question."),
            onError: (err) => toast.error(err.message),
          },
        );
      }}
    >
      <label htmlFor="personal-instructions">How should answers be written for you?</label>
      <p className="text-sm text-muted-foreground">
        For example: "I'm a tenant, not a lawyer. Explain terms simply." These shape tone and focus;
        they never let answers go beyond your documents.
      </p>
      <Textarea
        id="personal-instructions"
        value={text}
        maxLength={PERSONAL_INSTRUCTIONS_MAX}
        rows={3}
        onChange={(e) => setText(e.target.value)}
        placeholder="Anything answers should keep in mind about you"
      />
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-muted-foreground tabular-nums">
          {text.length}/{PERSONAL_INSTRUCTIONS_MAX}
        </span>
        <Button type="submit" size="sm" disabled={!changed || save.isPending}>
          {save.isPending ? "Saving…" : "Save instructions"}
        </Button>
      </div>
    </form>
  );
}

export function AnswersTab() {
  const { data, isPending, error, refetch } = useSettings();
  const save = useUpdateSettings();
  const [mode, setMode] = useAnswerMode();
  const set = (patch: Partial<UserSettings>) =>
    save.mutate(patch, { onError: (e) => toast.error(e.message || "Couldn't save. Try again.") });

  if (isPending)
    return (
      <div className="space-y-6" role="status" aria-busy="true" aria-label="Loading settings">
        <Skeleton className="h-56 w-full rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    );
  if (error || !data)
    return (
      <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5">
        <p>{error?.message ?? "Settings didn't load."}</p>
        <Button variant="outline" className="mt-3" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );

  const s = data.settings;
  const modes: SettingOption<AnswerMode>[] = [
    {
      value: "documents",
      label: "Documents",
      description: "Only your documents, every claim cited and checked",
    },
    {
      value: "research",
      label: data.capabilities.webResearch ? "Research" : "Research (not available now)",
      description: "Your documents first, then a separate web section with links",
    },
  ];
  return (
    <div className="space-y-6">
      <SettingsSection>
        <SettingsRow
          label="Answer mode"
          htmlFor="answer-mode"
          description="You can also switch it in the question box."
        >
          <SettingSelect id="answer-mode" value={mode} options={modes} onChange={setMode} />
        </SettingsRow>
        <SettingsRow
          label="Language"
          htmlFor="answer-language"
          description="For answers and new notes. Quotes stay in the document's own words."
        >
          <SettingSelect
            id="answer-language"
            value={s.language}
            options={LANGUAGE_OPTIONS}
            onChange={(v) => set({ language: v })}
          />
        </SettingsRow>
        <SettingsRow label="Answer length" htmlFor="answer-length">
          <SettingSelect
            id="answer-length"
            value={s.answerLength}
            options={LENGTH_OPTIONS}
            onChange={(v) => set({ answerLength: v })}
          />
        </SettingsRow>
        <SettingsRow
          label="Tables and visuals"
          htmlFor="rich-answers"
          description="Comparisons as tables; key figures, dates or steps as a small chart."
        >
          <Switch
            id="rich-answers"
            checked={s.richAnswers}
            onCheckedChange={(v) => set({ richAnswers: v })}
          />
        </SettingsRow>
        <SettingsRow
          label="Suggested follow-ups"
          htmlFor="follow-ups"
          description="Up to three next questions under each answer."
        >
          <Switch
            id="follow-ups"
            checked={s.followUps}
            onCheckedChange={(v) => set({ followUps: v })}
          />
        </SettingsRow>
      </SettingsSection>

      <SettingsSection
        title="Personal instructions"
        description="Applied to every chat, after a space's own instructions."
      >
        <Instructions value={s.personalInstructions} />
      </SettingsSection>
    </div>
  );
}
