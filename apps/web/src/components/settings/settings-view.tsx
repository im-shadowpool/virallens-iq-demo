"use client";

import {
  CloudIcon,
  DatabaseIcon,
  GearSixIcon,
  type Icon,
  SlidersHorizontalIcon,
  UserCircleIcon,
} from "@phosphor-icons/react";
import { Tabs as TabsPrimitive } from "radix-ui";
import { type SettingsTab, useShell } from "@/components/app/shell-context";
import { AnimatedIcon, type IconMotion } from "@/components/site/animated-icon";
import { Modal, ModalClose, ModalTitle } from "@/components/ui/modal";
import { AccountTab } from "./account-tab";
import { AnswersTab } from "./answers-tab";
import { GeneralTab } from "./general-tab";
import { DataTab } from "./privacy-tab";
import { StorageTab } from "./storage-tab";

const TABS: {
  id: SettingsTab;
  label: string;
  icon: Icon;
  motion: IconMotion;
  Panel: () => React.ReactNode;
}[] = [
  { id: "general", label: "General", icon: GearSixIcon, motion: "spin", Panel: GeneralTab },
  {
    id: "personalization",
    label: "Personalization",
    icon: SlidersHorizontalIcon,
    motion: "wiggle",
    Panel: AnswersTab,
  },
  { id: "storage", label: "Storage", icon: CloudIcon, motion: "pop", Panel: StorageTab },
  { id: "data", label: "Data controls", icon: DatabaseIcon, motion: "pop", Panel: DataTab },
  { id: "account", label: "Account", icon: UserCircleIcon, motion: "pop", Panel: AccountTab },
];

/**
 * Settings as a popup over whatever you were doing, laid out like ChatGPT's: close button and
 * sections on the left (a scrolling row on phones), the open section on the right as plain rows.
 * Opened from the account menu, the storage meter, or a link with ?settings=<tab>.
 */
export function SettingsDialog() {
  const { settingsTab, closeSettings, setSettingsTab } = useShell();
  const active = TABS.find((t) => t.id === settingsTab) ?? TABS[0];
  return (
    <Modal
      open={settingsTab !== null}
      onOpenChange={(o) => !o && closeSettings()}
      className="h-[min(86dvh,37rem)] shadow-[0_16px_48px_-16px_color-mix(in_oklch,var(--shadow-color)_28%,transparent)] sm:max-w-[46rem]"
    >
      <ModalTitle className="sr-only">Settings</ModalTitle>
      <TabsPrimitive.Root
        value={active?.id}
        onValueChange={(v) => setSettingsTab(v as SettingsTab)}
        orientation="vertical"
        className="flex min-h-0 flex-1 flex-col md:flex-row"
      >
        <div className="shrink-0 border-b md:w-48 md:border-r md:border-b-0 md:bg-muted/30">
          <p className="hidden px-4.5 pt-5 pb-3 font-semibold tracking-tight md:block">Settings</p>
          <TabsPrimitive.List
            aria-label="Settings sections"
            className="flex gap-0.5 overflow-x-auto p-2 [scrollbar-width:none] md:flex-col md:overflow-visible md:px-2.5 md:pt-0"
          >
            {TABS.map((t) => (
              <TabsPrimitive.Trigger
                key={t.id}
                value={t.id}
                className="group flex h-9 shrink-0 items-center gap-2.5 rounded-[10px] px-2.5 text-left text-sm text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=active]:bg-muted data-[state=active]:font-medium data-[state=active]:text-foreground"
              >
                <AnimatedIcon icon={t.icon} motion={t.motion} size={17} />
                {t.label}
              </TabsPrimitive.Trigger>
            ))}
          </TabsPrimitive.List>
        </div>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {TABS.map((t) => (
            <TabsPrimitive.Content
              key={t.id}
              value={t.id}
              className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-5 pb-8 outline-none [scrollbar-gutter:stable] sm:px-6"
            >
              {/* Inside the scroll area so the title's rule lines up with the rows below. */}
              <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b bg-popover pt-4 pb-3">
                <h2 className="text-lg font-semibold tracking-tight">{t.label}</h2>
                <ModalClose className="-mr-1.5" />
              </header>
              <div className="rise pt-2">
                <t.Panel />
              </div>
            </TabsPrimitive.Content>
          ))}
        </div>
      </TabsPrimitive.Root>
    </Modal>
  );
}
