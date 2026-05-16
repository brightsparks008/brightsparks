"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ImageIcon,
  Library,
  Map,
  Settings2,
  Users,
  Video,
  type LucideIcon
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger
} from "@/components/ui/sidebar";

type AdminDashboardShellProps = {
  adminEmail: string;
  onSignOut: () => Promise<void>;
  title: string;
  subtitle: string;
  children: React.ReactNode;
};

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  localhostOnly?: boolean;
};

const NAV_ITEMS: NavItem[] = [
  {
    href: "/admin",
    label: "Dashboard",
    icon: BarChart3
  },
  {
    href: "/admin/learning-paths",
    label: "Learning Paths",
    icon: Map
  },
  {
    href: "/admin/media",
    label: "Media",
    icon: ImageIcon
  },
  {
    href: "/admin/users",
    label: "Users",
    icon: Users
  },
  {
    href: "/admin/videos",
    label: "Videos",
    icon: Video
  },
  {
    href: "/admin/data-settings",
    label: "Data Settings",
    icon: Settings2,
    localhostOnly: true
  },
  {
    href: "/admin/docs",
    label: "Documentation",
    icon: Library
  }
];

export function AdminDashboardShell({
  adminEmail,
  onSignOut,
  title,
  subtitle,
  children
}: AdminDashboardShellProps) {
  const pathname = usePathname();
  const isLocalhost =
    typeof window !== "undefined" &&
    ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname.toLowerCase());
  const navItems = NAV_ITEMS.filter((item) => !item.localhostOnly || isLocalhost);

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon" variant="inset">
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel className="font-mono text-[11px] uppercase tracking-[0.22em]">
              BrightSparks
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {navItems.map((item) => (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={
                        item.href === "/admin"
                          ? pathname === "/admin"
                          : pathname === item.href || pathname.startsWith(`${item.href}/`)
                      }
                      tooltip={item.label}
                    >
                      <Link href={item.href}>
                        <item.icon />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="gap-1 px-2 pb-3 text-xs text-muted-foreground">
          <p className="truncate">{adminEmail}</p>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="relative border-b border-zinc-200/70 bg-gradient-to-r from-amber-50 via-cyan-50 to-emerald-50 px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <SidebarTrigger />
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.18em] text-zinc-500">
                  Admin Console
                </p>
                <p className="text-sm font-semibold">{title}</p>
                <p className="text-xs text-zinc-600">{subtitle}</p>
              </div>
            </div>
            <Button variant="outline" onClick={onSignOut}>
              Sign Out
            </Button>
          </div>
        </header>
        <main className="w-full px-4 py-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
