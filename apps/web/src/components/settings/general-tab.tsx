"use client";

import { DesktopIcon, MoonIcon, SunIcon } from "@phosphor-icons/react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient, useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { SettingsRow, SettingsSection } from "./section";

const THEMES = [
  { value: "light", label: "Light", icon: SunIcon },
  { value: "dark", label: "Dark", icon: MoonIcon },
  { value: "system", label: "Match my device", icon: DesktopIcon },
] as const;

function ThemeCards() {
  const { theme = "system", setTheme } = useTheme();
  // The stored theme is only known in the browser; render a neutral state until then.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <fieldset className="grid grid-cols-3 gap-2 sm:w-[26rem]">
      <legend className="sr-only">Theme</legend>
      {THEMES.map((t) => {
        const active = mounted && theme === t.value;
        return (
          <button
            key={t.value}
            type="button"
            aria-pressed={active}
            onClick={() => setTheme(t.value)}
            className={cn(
              "flex flex-col items-center gap-2 rounded-xl border px-2 py-3 text-center transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring",
              active && "border-primary bg-primary-soft/50 text-primary hover:bg-primary-soft/50",
            )}
          >
            <t.icon weight={active ? "fill" : "regular"} className="size-5" />
            <span className="text-sm font-medium">{t.label}</span>
          </button>
        );
      })}
    </fieldset>
  );
}

function NameForm() {
  const { data, refetch } = useSession();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const current = data?.user.name ?? "";
  useEffect(() => setName(current), [current]);
  const trimmed = name.trim();
  const changed = trimmed !== current && trimmed.length > 0;
  return (
    <form
      className="flex w-full gap-2 sm:w-[26rem]"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!changed || trimmed.length > 80) return;
        setSaving(true);
        const { error } = await authClient.updateUser({ name: trimmed });
        setSaving(false);
        if (error) toast.error(error.message || "Couldn't save your name. Try again.");
        else {
          toast.success("Name saved.");
          void refetch();
        }
      }}
    >
      <Input
        id="display-name"
        value={name}
        maxLength={80}
        autoComplete="name"
        onChange={(e) => setName(e.target.value)}
        disabled={!data}
      />
      <Button type="submit" variant="outline" disabled={!changed || saving}>
        {saving ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}

export function GeneralTab() {
  return (
    <div className="space-y-6">
      <SettingsSection title="Profile">
        <SettingsRow
          label="Your name"
          htmlFor="display-name"
          description="Shown in the sidebar and on emails we send you."
        >
          <NameForm />
        </SettingsRow>
      </SettingsSection>
      <SettingsSection title="Appearance" description="Saved in this browser.">
        <SettingsRow label="Theme">
          <ThemeCards />
        </SettingsRow>
      </SettingsSection>
    </div>
  );
}
