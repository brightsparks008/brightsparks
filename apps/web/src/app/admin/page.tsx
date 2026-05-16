"use client";

import { AdminPageClient } from "@/components/admin/admin-page-client";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";

export default function AdminPage() {
  if (!process.env.NEXT_PUBLIC_CONVEX_URL) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-zinc-100 px-6">
        <Card className="max-w-lg">
          <CardHeader>
            <CardTitle>Convex URL is missing</CardTitle>
            <CardDescription>
              Set <code>NEXT_PUBLIC_CONVEX_URL</code> in <code>apps/web/.env.local</code>.
            </CardDescription>
          </CardHeader>
        </Card>
      </main>
    );
  }

  return <AdminPageClient />;
}
