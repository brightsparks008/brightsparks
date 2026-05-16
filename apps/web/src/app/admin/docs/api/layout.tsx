"use client";

import Link from "next/link";
import { AdminAuthGate } from "@/components/admin/admin-auth-gate";
import { Button } from "@/components/ui/button";

export default function ApiDocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminAuthGate>
      {({ adminEmail, onSignOut }) => (
        <main className="min-h-screen bg-zinc-50">
          <header className="border-b border-zinc-200/70 bg-white">
            <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between px-4 py-3">
              <div className="flex items-center gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link href="/admin/docs">Back to Documentation</Link>
                </Button>
                <p className="text-xs text-zinc-500">{adminEmail}</p>
              </div>
              <Button variant="outline" onClick={onSignOut}>
                Sign Out
              </Button>
            </div>
          </header>
          <div className="mx-auto w-full max-w-[1600px] px-4 py-6">
            {children}
          </div>
        </main>
      )}
    </AdminAuthGate>
  );
}
