"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export const SETTINGS_TABS = ["general", "personalization", "storage", "data", "account"] as const;
export type SettingsTab = (typeof SETTINGS_TABS)[number];

/** Old links (?tab=answers, ?tab=privacy) still land on the right section. */
const ALIASES: Record<string, SettingsTab> = { answers: "personalization", privacy: "data" };
export const toSettingsTab = (v: string | null | undefined): SettingsTab | null =>
  !v
    ? null
    : (SETTINGS_TABS as readonly string[]).includes(v)
      ? (v as SettingsTab)
      : (ALIASES[v] ?? null);

type Shell = {
  title: string | null;
  setTitle: (t: string | null) => void;
  settingsTab: SettingsTab | null;
  openSettings: (tab?: SettingsTab) => void;
  closeSettings: () => void;
  setSettingsTab: (tab: SettingsTab) => void;
};

const ShellContext = createContext<Shell | null>(null);

export function useShell() {
  const ctx = useContext(ShellContext);
  if (!ctx) throw new Error("useShell outside ShellProvider");
  return ctx;
}

/**
 * Sets the page's name: the browser tab reads "<title> · ViralLens IQ" and the phone top bar
 * shows it. Pass null while the name is still loading.
 */
export function usePageTitle(title: string | null | undefined) {
  const { setTitle } = useShell();
  useEffect(() => {
    if (!title) return;
    setTitle(title);
    document.title = `${title} · ViralLens IQ`;
  }, [title, setTitle]);
}

export function ShellProvider({ children }: { children: ReactNode }) {
  const [title, setTitle] = useState<string | null>(null);
  const [settingsTab, setSettingsTab] = useState<SettingsTab | null>(null);
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // A link like /app?settings=storage opens the popup on arrival; the param is then removed so
  // closing it doesn't leave a stale URL behind.
  const requested = toSettingsTab(params.get("settings"));
  useEffect(() => {
    if (!requested) return;
    setSettingsTab(requested);
    const next = new URLSearchParams(params);
    next.delete("settings");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [requested, params, pathname, router]);

  const openSettings = useCallback((tab: SettingsTab = "general") => setSettingsTab(tab), []);
  const closeSettings = useCallback(() => setSettingsTab(null), []);

  const value = useMemo(
    () => ({ title, setTitle, settingsTab, openSettings, closeSettings, setSettingsTab }),
    [title, settingsTab, openSettings, closeSettings],
  );
  return <ShellContext.Provider value={value}>{children}</ShellContext.Provider>;
}
