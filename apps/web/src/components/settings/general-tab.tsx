"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient, useSession } from "@/lib/auth-client";
import { SettingsRow, SettingsSection } from "./section";
import { type SettingOption, SettingSelect } from "./setting-select";

const THEMES: SettingOption<"light" | "dark" | "system">[] = [
  { value: "system", label: "System", description: "Match your device" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

function ThemeSelect() {
  const { theme = "system", setTheme } = useTheme();
  // The stored theme is only known in the browser; show "System" until then.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const value = mounted && (theme === "light" || theme === "dark") ? theme : "system";
  return <SettingSelect id="theme" value={value} options={THEMES} onChange={setTheme} />;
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
      className="flex w-full gap-2 sm:w-72"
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
      <SettingsSection>
        <SettingsRow label="Theme" htmlFor="theme" description="Saved in this browser.">
          <ThemeSelect />
        </SettingsRow>
        <SettingsRow
          label="Your name"
          htmlFor="display-name"
          description="Shown in the sidebar and on emails we send you."
        >
          <NameForm />
        </SettingsRow>
      </SettingsSection>
    </div>
  );
}
