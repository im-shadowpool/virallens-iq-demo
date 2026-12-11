"use client";

import {
  BooksIcon,
  ChatsCircleIcon,
  type Icon,
  NotebookIcon,
  PlusIcon,
  StackIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { SidebarStorage } from "@/components/settings/storage-meter";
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
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { useConversations } from "@/hooks/use-chat";
import { UserMenu } from "./user-menu";

const NAV: { href: string; label: string; icon: Icon; exact?: boolean }[] = [
  { href: "/app", label: "Library", icon: BooksIcon, exact: true },
  { href: "/app/ask", label: "Ask", icon: ChatsCircleIcon },
  { href: "/app/spaces", label: "Spaces", icon: StackIcon },
  { href: "/app/notes", label: "Notes", icon: NotebookIcon },
];

export function AppSidebar({
  user,
}: {
  user: { name: string; email: string; image?: string | null } | undefined;
}) {
  const pathname = usePathname();
  const search = useSearchParams();
  const activeChat = pathname === "/app/ask" ? search.get("c") : null;
  const chats = useConversations();
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-14 justify-center px-3">
        <Link href="/app" aria-label="ViralLens IQ library" className="w-fit">
          <Logo
            className="group-data-[collapsible=icon]:[&>span:last-child]:hidden"
            markClassName="size-7"
          />
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV.map(({ href, label, icon: NavIcon, exact }) => {
                const active =
                  href === "/app"
                    ? pathname === "/app" || pathname.startsWith("/app/documents")
                    : exact
                      ? pathname === href
                      : pathname.startsWith(href);
                return (
                  <SidebarMenuItem key={href}>
                    <SidebarMenuButton asChild isActive={active} tooltip={label}>
                      <Link href={href}>
                        <NavIcon weight={active ? "fill" : "regular"} />
                        <span>{label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup className="group-data-[collapsible=icon]:hidden">
          <SidebarGroupLabel>Recent chats</SidebarGroupLabel>
          <SidebarGroupAction asChild title="New chat">
            <Link href="/app/ask" aria-label="New chat">
              <PlusIcon />
            </Link>
          </SidebarGroupAction>
          <SidebarGroupContent>
            <SidebarMenu>
              {chats.isPending ? (
                ["w-4/5", "w-3/5", "w-2/3"].map((w) => (
                  <SidebarMenuItem key={w} className="flex h-8 items-center px-2">
                    <Skeleton className={`h-4 ${w}`} />
                  </SidebarMenuItem>
                ))
              ) : chats.data?.length ? (
                chats.data.slice(0, 30).map((c) => (
                  <SidebarMenuItem key={c.id}>
                    <SidebarMenuButton asChild isActive={activeChat === c.id}>
                      <Link href={`/app/ask?c=${c.id}`}>
                        <span>{c.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))
              ) : (
                <p className="px-2 py-1.5 text-sm text-sidebar-foreground/60">
                  {chats.error ? "Chats didn't load." : "No chats yet."}
                </p>
              )}
            </SidebarMenu>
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
            <div className="flex-1 space-y-1.5 group-data-[collapsible=icon]:hidden">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-3 w-32" />
            </div>
          </div>
        )}
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
