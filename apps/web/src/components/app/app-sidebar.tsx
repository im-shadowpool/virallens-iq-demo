"use client";

import { BooksIcon, ChatsCircleIcon, type Icon } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { UserMenu } from "./user-menu";

const NAV: { href: string; label: string; icon: Icon; exact?: boolean }[] = [
  { href: "/app", label: "Library", icon: BooksIcon, exact: true },
  { href: "/app/ask", label: "Ask", icon: ChatsCircleIcon },
];

export function AppSidebar({
  user,
}: {
  user: { name: string; email: string; image?: string | null } | undefined;
}) {
  const pathname = usePathname();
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
      </SidebarContent>
      <SidebarFooter>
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
