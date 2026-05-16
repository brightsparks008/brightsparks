import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { DataSettingsPageClient } from "@/components/admin/data-settings-page-client";

function isLocalHost(host: string) {
  const hostname = host.split(":")[0]?.toLowerCase() ?? "";
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
}

export default async function DataSettingsPage() {
  const host = (await headers()).get("host") ?? "";
  if (!isLocalHost(host)) {
    notFound();
  }

  return <DataSettingsPageClient />;
}
