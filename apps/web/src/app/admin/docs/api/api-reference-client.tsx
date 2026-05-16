"use client";

import dynamic from "next/dynamic";
import "@scalar/api-reference-react/style.css";

const ApiReferenceReact = dynamic(
  () => import("@scalar/api-reference-react").then((module) => module.ApiReferenceReact),
  { ssr: false }
);

type ApiReferenceClientProps = {
  showDownloadButton: boolean;
};

export function ApiReferenceClient({ showDownloadButton }: ApiReferenceClientProps) {
  return (
    <div className="not-prose space-y-4">
      <h1 className="text-3xl font-bold text-zinc-900">Mobile API Reference</h1>
      <p className="text-sm text-zinc-600">
        Interactive documentation for the mobile REST API endpoints served from{" "}
        <code>/api/mobile/*</code>.
      </p>

      <div className="overflow-hidden rounded-lg border border-zinc-200">
        <ApiReferenceReact
          configuration={{
            url: "/api/mobile/openapi.json",
            theme: "default",
            darkMode: false,
            hideDownloadButton: !showDownloadButton,
            showSidebar: true,
          }}
        />
      </div>
    </div>
  );
}
