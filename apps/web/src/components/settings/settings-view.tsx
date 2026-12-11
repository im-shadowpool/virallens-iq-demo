"use client";

import {
  ChatCenteredTextIcon,
  CloudIcon,
  GearSixIcon,
  type Icon,
  ShieldCheckIcon,
  UserCircleIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { PAGE_WIDTH } from "@/lib/layout";
import { cn } from "@/lib/utils";
import { AccountTab } from "./account-tab";
import { AnswersTab } from "./answers-tab";
import { GeneralTab } from "./general-tab";
import { PrivacyTab } from "./privacy-tab";
import { StorageTab } from "./storage-tab";

const TABS = [
  { id: "general", label: "General", icon: GearSixIcon, Panel: GeneralTab },
  { id: "answers", label: "Answers", icon: ChatCenteredTextIcon, Panel: AnswersTab },
  { id: "storage", label: "Storage", icon: CloudIcon, Panel: StorageTab },
  { id: "account", label: "Account", icon: UserCircleIcon, Panel: AccountTab },
  { id: "privacy", label: "Privacy", icon: ShieldCheckIcon, Panel: PrivacyTab },
] as const satisfies readonly {
  id: string;
  label: string;
  icon: Icon;
  Panel: () => React.ReactNode;
}[];

export function SettingsView() {
  const requested = useSearchParams().get("tab");
  const active = TABS.find((t) => t.id === requested) ?? TABS[0];
  const Panel = active.Panel;
  const nav = useRef<HTMLUListElement>(null);
  // On phones the tabs scroll sideways; keep the open one in view.
  useEffect(() => {
    nav.current
      ?.querySelector<HTMLElement>(`[data-tab="${active.id}"]`)
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [active.id]);
  return (
    <div className={cn(PAGE_WIDTH, "max-w-5xl py-4 md:py-8")}>
      <h2 className="text-2xl font-semibold tracking-tight">Settings</h2>
      <div className="mt-6 flex flex-col gap-6 md:flex-row md:gap-10">
        <nav aria-label="Settings sections" className="md:w-48 md:shrink-0">
          <ul
            ref={nav}
            className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 md:flex-col md:overflow-visible"
          >
            {TABS.map((t) => {
              const on = t.id === active.id;
              return (
                <li key={t.id} data-tab={t.id} className="shrink-0">
                  <Link
                    href={`/app/settings?tab=${t.id}`}
                    aria-current={on ? "page" : undefined}
                    scroll={false}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-3 py-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
                      on && "bg-muted font-medium text-foreground",
                    )}
                  >
                    <t.icon weight={on ? "fill" : "regular"} className="size-5" />
                    {t.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="min-w-0 flex-1 pb-12">
          <h3 className="sr-only">{active.label}</h3>
          <Panel />
        </div>
      </div>
    </div>
  );
}
