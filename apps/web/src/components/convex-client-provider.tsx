"use client";

import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { ReactNode, useMemo } from "react";

type ConvexClientProviderProps = {
  children: ReactNode;
};

export function ConvexClientProvider({ children }: ConvexClientProviderProps) {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;

  const client = useMemo(() => {
    return url ? new ConvexReactClient(url) : null;
  }, [url]);

  if (!client) {
    return <>{children}</>;
  }

  return (
    <ConvexProvider client={client}>
      <ConvexAuthProvider client={client}>{children}</ConvexAuthProvider>
    </ConvexProvider>
  );
}
