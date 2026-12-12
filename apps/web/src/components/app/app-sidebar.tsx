"use client";

import {
  FolderSimpleIcon,
  FoldersIcon,
  NotePencilIcon,
  PlusIcon,
  SidebarSimpleIcon,
} from "@phosphor-icons/react";
import type { ConversationSummary } from "@viq/shared";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/brand/logo";
import { SidebarStorage } from "@/components/settings/storage-meter";
import { AnimatedIcon } from "@/components/site/animated-icon";
import { SpaceFormDialog } from "@/components/spaces/space-form-dialog";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useConversations } from "@/hooks/use-chat";
import { useSpaces } from "@/hooks/use-spaces";
import { ChatActions } from "./chat-actions";
import { UserMenu } from "./user-menu";

const SPACES_SHOWN = 6;

/** Open and close the sidebar from inside it (Ctrl/⌘ B works too). */
function SidebarToggle() {
  const { toggleSidebar, state, isMobile } = useSidebar();
  const label = isMobile || state === "expanded" ? "Close sidebar" : "Open sidebar";
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={toggleSidebar}
          aria-label={label}
          className="group shrink-0 text-sidebar-foreground/70 hover:text-sidebar-foreground"
        >
          <AnimatedIcon icon={SidebarSimpleIcon} motion="slide" size={18} />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="right">
        {label} <span className="ml-1 text-background/70">Ctrl B</span>
      </TooltipContent>
    </Tooltip>
  );
}

function ChatList({
  chats,
  activeId,
  onNavigate,
}: {
  chats: ConversationSummary[];
  activeId: string | null;
  onNavigate: () => void;
}) {
  return (
    <SidebarMenu>
      {chats.map((c, i) => (
        <SidebarMenuItem key={c.id} className="rise" style={{ "--i": i } as React.CSSProperties}>
          <SidebarMenuButton asChild isActive={activeId === c.id}>
            <Link href={`/app/ask?c=${c.id}`} onClick={onNavigate}>
              <span>{c.title}</span>
            </Link>
          </SidebarMenuButton>
          <ChatActions chat={c} />
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}

export function AppSidebar({
  user,
}: {
  user: { name: string; email: string; image?: string | null } | undefined;
}) {
  const pathname = usePathname();
  const search = useSearchParams();
  const { isMobile, setOpenMobile } = useSidebar();
  const chats = useConversations();
  const spaces = useSpaces();
  const [creating, setCreating] = useState(false);
  const [allSpaces, setAllSpaces] = useState(false);

  const onAsk = pathname === "/app/ask";
  const activeChat = onAsk ? search.get("c") : null;
  const activeSpace = pathname === "/app" ? search.get("space") : null;
  const closeOnPhone = () => {
    if (isMobile) setOpenMobile(false);
  };

  const pinned = chats.data?.filter((c) => c.pinned) ?? [];
  const recent = chats.data?.filter((c) => !c.pinned).slice(0, 40) ?? [];
  const spaceList = spaces.data ?? [];
  const shownSpaces = allSpaces ? spaceList : spaceList.slice(0, SPACES_SHOWN);

  const nav = [
    {
      href: "/app/ask",
      label: "New chat",
      icon: NotePencilIcon,
      motion: "tilt" as const,
      active: onAsk && !activeChat,
    },
    {
      href: "/app",
      label: "Library",
      icon: FoldersIcon,
      motion: "pop" as const,
      active: (pathname === "/app" && !activeSpace) || pathname.startsWith("/app/documents"),
    },
  ];

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-14 flex-row items-center justify-between gap-2 px-3 group-data-[collapsible=icon]/sidebar:justify-center group-data-[collapsible=icon]/sidebar:px-2">
        <Link
          href="/app"
          aria-label="ViralLens IQ library"
          onClick={closeOnPhone}
          className="w-fit group-data-[collapsible=icon]/sidebar:hidden"
        >
          <Logo markClassName="size-7" />
        </Link>
        <SidebarToggle />
      </SidebarHeader>

      <SidebarContent className="scrollbar-thin">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {nav.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton asChild isActive={item.active} tooltip={item.label}>
                    <Link href={item.href} onClick={closeOnPhone} className="group">
                      <AnimatedIcon
                        icon={item.icon}
                        motion={item.motion}
                        weight={item.active ? "fill" : "regular"}
                        size={16}
                      />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className="group-data-[collapsible=icon]/sidebar:hidden">
          <SidebarGroupLabel>Spaces</SidebarGroupLabel>
          <SidebarGroupAction title="New space" onClick={() => setCreating(true)} className="group">
            <AnimatedIcon icon={PlusIcon} motion="spin" size={16} />
            <span className="sr-only">New space</span>
          </SidebarGroupAction>
          <SidebarGroupContent>
            <SidebarMenu>
              {spaces.isPending ? (
                ["w-3/5", "w-2/5"].map((w) => (
                  <SidebarMenuItem key={w} className="flex h-8 items-center gap-2 px-2">
                    <Skeleton className="size-4 rounded" />
                    <Skeleton className={`h-4 ${w}`} />
                  </SidebarMenuItem>
                ))
              ) : spaceList.length ? (
                <>
                  {shownSpaces.map((s, i) => {
                    const on = activeSpace === s.id;
                    return (
                      <SidebarMenuItem
                        key={s.id}
                        className="rise"
                        style={{ "--i": i } as React.CSSProperties}
                      >
                        <SidebarMenuButton asChild isActive={on}>
                          <Link
                            href={`/app?space=${s.id}`}
                            onClick={closeOnPhone}
                            className="group"
                          >
                            <AnimatedIcon
                              icon={FolderSimpleIcon}
                              motion="fill"
                              weight={on ? "fill" : "regular"}
                              size={16}
                              className="text-primary"
                            />
                            <span>{s.name}</span>
                          </Link>
                        </SidebarMenuButton>
                        <SidebarMenuAction asChild showOnHover className="group">
                          <Link
                            href={`/app/ask?space=${s.id}`}
                            onClick={closeOnPhone}
                            title={`New chat in ${s.name}`}
                          >
                            <AnimatedIcon icon={PlusIcon} motion="spin" size={16} />
                            <span className="sr-only">New chat in {s.name}</span>
                          </Link>
                        </SidebarMenuAction>
                      </SidebarMenuItem>
                    );
                  })}
                  {spaceList.length > SPACES_SHOWN ? (
                    <SidebarMenuItem>
                      <SidebarMenuButton
                        onClick={() => setAllSpaces((v) => !v)}
                        className="text-sidebar-foreground/70"
                      >
                        {allSpaces ? "Show fewer" : `Show all ${spaceList.length}`}
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ) : null}
                </>
              ) : (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    onClick={() => setCreating(true)}
                    className="group text-sidebar-foreground/70"
                  >
                    <AnimatedIcon icon={FolderSimpleIcon} motion="fill" size={16} />
                    <span>Make your first space</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {pinned.length ? (
          <SidebarGroup className="group-data-[collapsible=icon]/sidebar:hidden">
            <SidebarGroupLabel>Pinned</SidebarGroupLabel>
            <SidebarGroupContent>
              <ChatList chats={pinned} activeId={activeChat} onNavigate={closeOnPhone} />
            </SidebarGroupContent>
          </SidebarGroup>
        ) : null}

        <SidebarGroup className="group-data-[collapsible=icon]/sidebar:hidden">
          <SidebarGroupLabel>Recents</SidebarGroupLabel>
          <SidebarGroupAction asChild title="New chat" className="group">
            <Link href="/app/ask" onClick={closeOnPhone}>
              <AnimatedIcon icon={PlusIcon} motion="spin" size={16} />
              <span className="sr-only">New chat</span>
            </Link>
          </SidebarGroupAction>
          <SidebarGroupContent>
            {chats.isPending ? (
              <SidebarMenu>
                {["w-4/5", "w-3/5", "w-2/3", "w-1/2"].map((w) => (
                  <SidebarMenuItem key={w} className="flex h-8 items-center px-2">
                    <Skeleton className={`h-4 ${w}`} />
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            ) : recent.length ? (
              <ChatList chats={recent} activeId={activeChat} onNavigate={closeOnPhone} />
            ) : (
              <p className="px-2 py-1.5 text-sm text-sidebar-foreground/60">
                {chats.error
                  ? "Chats didn't load."
                  : pinned.length
                    ? "Everything else is pinned."
                    : "Your chats will show up here."}
              </p>
            )}
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        {user ? <SidebarStorage /> : null}
        {user ? (
          <UserMenu user={user} />
        ) : (
          <div className="flex h-12 items-center gap-2 px-2" aria-hidden>
            <Skeleton className="size-8 rounded-lg" />
            <div className="flex-1 space-y-1.5 group-data-[collapsible=icon]/sidebar:hidden">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-3 w-32" />
            </div>
          </div>
        )}
      </SidebarFooter>
      <SidebarRail />
      <SpaceFormDialog open={creating} onOpenChange={setCreating} />
    </Sidebar>
  );
}
