"use client";

import { healthGetStatus } from "@repo/convex/functions";
import { useQuery } from "convex/react";

export function HealthStatus() {
  if (!process.env.NEXT_PUBLIC_CONVEX_URL) {
    return (
      <p className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-900">
        Set <code>NEXT_PUBLIC_CONVEX_URL</code> to connect this app to Convex.
      </p>
    );
  }

  return <ConnectedHealthStatus />;
}

function ConnectedHealthStatus() {
  const status = useQuery(healthGetStatus);

  if (status === undefined) {
    return <p>Loading Convex...</p>;
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <p className="font-medium">Convex Status: {status.status}</p>
      <p className="text-sm text-slate-600">Source: {status.source}</p>
      <p className="text-sm text-slate-600">
        Timestamp: {new Date(status.timestamp).toISOString()}
      </p>
    </div>
  );
}
