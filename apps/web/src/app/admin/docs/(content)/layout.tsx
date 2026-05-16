"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AdminAuthGate } from "@/components/admin/admin-auth-gate";
import { AdminDashboardShell } from "@/components/admin/admin-dashboard-shell";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const docsConfig = {
  sidebarNav: [
    {
      title: "Welcome Overview",
      href: "/admin/docs",
    },
    {
      title: "User Management",
      href: "/admin/docs/users",
    },
    {
      title: "Topics & Lessons",
      href: "/admin/docs/content",
    },
    {
      title: "Puzzle Sets",
      href: "/admin/docs/puzzle-sets",
    },
    {
      title: "Media & Videos",
      href: "/admin/docs/media",
    },
  ],
};

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const showApiReference = process.env.NODE_ENV !== "production";
  const sidebarNav = showApiReference
    ? [
        ...docsConfig.sidebarNav,
        {
          title: "API Reference",
          href: "/admin/docs/api",
        },
      ]
    : docsConfig.sidebarNav;

  return (
    <AdminAuthGate>
      {({ adminEmail, onSignOut }) => (
        <AdminDashboardShell
          adminEmail={adminEmail}
          onSignOut={onSignOut}
          title="Documentation"
          subtitle="Learn how to manage the BrightSparks platform."
        >
          <div className="relative mt-2 grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)]">
            <aside>
              <nav className="flex gap-2 overflow-x-auto pb-3 lg:flex-col lg:overflow-visible lg:pb-0">
                {sidebarNav.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      buttonVariants({ variant: "ghost" }),
                      pathname === item.href
                        ? "bg-zinc-100 font-medium text-emerald-700"
                        : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900",
                      "h-auto justify-start whitespace-nowrap rounded-md px-4 py-2 text-sm transition-colors lg:whitespace-normal"
                    )}
                  >
                    {item.title}
                  </Link>
                ))}
              </nav>
            </aside>
            <div className="w-full max-w-5xl">
              <Card className="border-zinc-200/70 bg-white shadow-sm">
                <CardContent className="p-6 sm:p-8 lg:p-10">
                  <div className="prose prose-zinc max-w-none prose-headings:scroll-m-20 prose-headings:font-semibold prose-h1:mb-3 prose-h1:text-3xl prose-h1:tracking-normal prose-h2:mt-10 prose-h2:border-t prose-h2:border-zinc-200 prose-h2:pt-6 prose-h2:text-xl prose-h3:text-base prose-p:leading-7 prose-li:my-1 prose-a:text-emerald-700 prose-img:rounded-lg prose-img:border prose-img:border-zinc-200 prose-hr:border-zinc-200">
                    {children}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </AdminDashboardShell>
      )}
    </AdminAuthGate>
  );
}
