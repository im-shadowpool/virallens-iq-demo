"use client";

import {
  CaretDownIcon,
  CheckIcon,
  FilesIcon,
  GlobeHemisphereWestIcon,
  TranslateIcon,
} from "@phosphor-icons/react";
import {
  type AnswerLength,
  type AnswerMode,
  LANGUAGES,
  type LanguageCode,
  nativeLanguageName,
} from "@viq/shared";
import { AnimatedIcon } from "@/components/site/animated-icon";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const MODES: { value: AnswerMode; label: string; description: string; icon: typeof FilesIcon }[] = [
  {
    value: "documents",
    label: "Documents",
    description: "Only what your documents say. Every claim cited and checked.",
    icon: FilesIcon,
  },
  {
    value: "research",
    label: "Research",
    description:
      "Your documents first, then the web for anything beyond them, kept separate with links.",
    icon: GlobeHemisphereWestIcon,
  },
];

/** Documents only, or documents plus a clearly separate web section. */
export function ModePicker({
  mode,
  onChange,
  researchAvailable,
  disabled,
}: {
  mode: AnswerMode;
  onChange: (m: AnswerMode) => void;
  researchAvailable: boolean;
  disabled?: boolean;
}) {
  const current = MODES.find((m) => m.value === mode) ?? MODES[0];
  const Icon = current?.icon ?? FilesIcon;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={disabled}
          aria-label={`Answer mode: ${current?.label}`}
          className={cn(
            "group h-9 gap-1.5 rounded-full px-2.5 text-base text-muted-foreground",
            mode === "research" && "bg-primary-soft text-primary hover:bg-primary-soft",
          )}
        >
          <AnimatedIcon
            icon={Icon}
            motion={mode === "research" ? "spin" : "pop"}
            size={16}
            weight={mode === "research" ? "fill" : "regular"}
          />
          <span className="hidden sm:inline">{current?.label}</span>
          <CaretDownIcon className="size-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="text-sm font-normal text-muted-foreground">
          How should I answer?
        </DropdownMenuLabel>
        {MODES.map((m) => {
          const off = m.value === "research" && !researchAvailable;
          return (
            <DropdownMenuItem
              key={m.value}
              disabled={off}
              onSelect={() => onChange(m.value)}
              className="items-start gap-3 py-2.5"
            >
              <m.icon className="mt-0.5 size-5 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{m.label}</span>
                <span className="block text-sm text-muted-foreground">
                  {off
                    ? "Not available right now (today's web searches are used up)."
                    : m.description}
                </span>
              </span>
              {mode === m.value ? <CheckIcon className="mt-0.5 size-4 text-primary" /> : null}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Which language answers are written in. Quotes stay in the document's own words. */
export function LanguagePicker({
  language,
  onChange,
  disabled,
}: {
  language: LanguageCode;
  onChange: (l: LanguageCode) => void;
  disabled?: boolean;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={disabled}
          aria-label={`Answer language: ${nativeLanguageName(language)}`}
          className="group h-9 gap-1.5 rounded-full px-2.5 text-base text-muted-foreground"
        >
          <AnimatedIcon icon={TranslateIcon} motion="wiggle" size={16} />
          <span className={language === "en" ? "hidden sm:inline" : undefined}>
            {language === "en" ? "English" : nativeLanguageName(language)}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        collisionPadding={12}
        className="scrollbar-thin max-h-(--radix-dropdown-menu-content-available-height) w-60 overflow-y-auto"
      >
        <DropdownMenuLabel className="text-sm font-normal text-muted-foreground">
          Answer in
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup value={language} onValueChange={(v) => onChange(v as LanguageCode)}>
          {LANGUAGES.map((l) => (
            <DropdownMenuRadioItem
              key={l.code}
              value={l.code}
              className={cn(
                // No tick column: the chosen language is shown by its tinted, bold row.
                "justify-between gap-3 py-1.5 pr-2.5 pl-2.5 [&>[data-slot=dropdown-menu-radio-item-indicator]]:hidden",
                "data-[state=checked]:bg-primary-soft data-[state=checked]:font-medium data-[state=checked]:text-primary data-[state=checked]:focus:bg-primary-soft data-[state=checked]:focus:text-primary",
              )}
            >
              <span lang={l.code}>{l.native}</span>
              {l.code !== "en" ? (
                <span className="text-sm font-normal text-muted-foreground">{l.name}</span>
              ) : null}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export const LENGTHS: { value: AnswerLength; label: string; description: string }[] = [
  { value: "concise", label: "Short", description: "The answer in a sentence or two." },
  { value: "balanced", label: "Balanced", description: "The answer, plus a little context." },
  {
    value: "detailed",
    label: "Detailed",
    description: "Fuller context: conditions, exceptions, examples.",
  },
];
