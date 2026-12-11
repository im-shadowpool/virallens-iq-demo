"use client";

import { FilesIcon, GlobeHemisphereWestIcon } from "@phosphor-icons/react";
import {
  type AnswerLength,
  LANGUAGES,
  type LanguageCode,
  PERSONAL_INSTRUCTIONS_MAX,
  type UserSettings,
} from "@viq/shared";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useSettings, useUpdateSettings } from "@/hooks/use-account";
import { cn } from "@/lib/utils";
import { SettingsRow, SettingsSection } from "./section";

const LENGTHS: { value: AnswerLength; label: string; description: string }[] = [
  { value: "concise", label: "Concise", description: "The answer in a sentence or two." },
  {
    value: "balanced",
    label: "Balanced",
    description: "The answer plus the context that matters.",
  },
  {
    value: "detailed",
    label: "Detailed",
    description: "Fuller explanations, conditions and next steps.",
  },
];

function Instructions({ value }: { value: string }) {
  const save = useUpdateSettings();
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const changed = text.trim() !== value;
  return (
    <form
      className="space-y-3 px-5 py-4"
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
      <label htmlFor="personal-instructions" className="font-medium">
        How should answers be written for you?
      </label>
      <p className="text-muted-foreground">
        For example: "I'm a tenant, not a lawyer. Explain terms simply." These shape tone and focus;
        they never let answers go beyond your documents.
      </p>
      <Textarea
        id="personal-instructions"
        value={text}
        maxLength={PERSONAL_INSTRUCTIONS_MAX}
        rows={4}
        onChange={(e) => setText(e.target.value)}
        placeholder="Anything answers should keep in mind about you"
      />
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-muted-foreground tabular-nums">
          {text.length}/{PERSONAL_INSTRUCTIONS_MAX}
        </span>
        <Button type="submit" variant="outline" disabled={!changed || save.isPending}>
          {save.isPending ? "Saving…" : "Save instructions"}
        </Button>
      </div>
    </form>
  );
}

export function AnswersTab() {
  const { data, isPending, error, refetch } = useSettings();
  const save = useUpdateSettings();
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
  return (
    <div className="space-y-6">
      <SettingsSection
        title="Answer modes"
        description="Pick a mode in the question box, next to the microphone."
      >
        <div className="grid gap-3 px-5 py-4 sm:grid-cols-2">
          <div className="rounded-xl bg-muted/50 p-4">
            <p className="flex items-center gap-2 font-medium">
              <FilesIcon className="size-5 text-primary" /> Documents
            </p>
            <p className="mt-1 text-muted-foreground">
              Answers only from your documents. Every claim is cited and its quote checked word for
              word. If the documents don't say, you get no answer instead of a guess.
            </p>
          </div>
          <div className="rounded-xl bg-muted/50 p-4">
            <p className="flex items-center gap-2 font-medium">
              <GlobeHemisphereWestIcon className="size-5 text-primary" /> Research
            </p>
            <p className="mt-1 text-muted-foreground">
              The same checked answer first, then a separate "Beyond your documents" section from
              the web, with links. Only your question is searched, never your documents' text.
              {data.capabilities.webResearch ? "" : " Not available right now."}
            </p>
          </div>
        </div>
      </SettingsSection>

      <SettingsSection title="Answers">
        <SettingsRow
          label="Language"
          htmlFor="answer-language"
          description="Answers and new notes are written in this language. Quotes stay in the document's own words."
        >
          <Select value={s.language} onValueChange={(v) => set({ language: v as LanguageCode })}>
            <SelectTrigger id="answer-language" className="w-full sm:w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGES.map((l) => (
                <SelectItem key={l.code} value={l.code}>
                  <span lang={l.code}>{l.native}</span>
                  {l.code !== "en" ? (
                    <span className="text-muted-foreground">· {l.name}</span>
                  ) : null}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingsRow>
        <div className="px-5 py-4">
          <p id="length-label" className="font-medium">
            Answer length
          </p>
          <RadioGroup
            aria-labelledby="length-label"
            value={s.answerLength}
            onValueChange={(v) => set({ answerLength: v as AnswerLength })}
            className="mt-3 grid gap-2 sm:grid-cols-3"
          >
            {LENGTHS.map((l) => (
              <label
                key={l.value}
                htmlFor={`length-${l.value}`}
                className={cn(
                  "flex cursor-pointer gap-3 rounded-xl border p-3.5 transition-colors hover:bg-muted/60",
                  s.answerLength === l.value &&
                    "border-primary bg-primary-soft/40 hover:bg-primary-soft/40",
                )}
              >
                <RadioGroupItem id={`length-${l.value}`} value={l.value} className="mt-1" />
                <span>
                  <span className="block font-medium">{l.label}</span>
                  <span className="block text-sm text-muted-foreground">{l.description}</span>
                </span>
              </label>
            ))}
          </RadioGroup>
        </div>
        <SettingsRow
          label="Tables and visuals"
          htmlFor="rich-answers"
          description="Comparisons come as tables, and key figures, dates or steps as a small chart. Every figure is checked against its source."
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
