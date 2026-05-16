"use client"

import { ConvexAuthProvider } from "@convex-dev/auth/react"
import { ConvexProvider, ConvexReactClient } from "convex/react"
import { useMemo, type ReactNode } from "react"
import { AuthSessionFallbackProvider, AuthSessionProvider } from "@/lib/auth/auth-session"

export function AppProviders({ children }: { children: ReactNode }) {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL?.trim()
  const client = useMemo(() => {
    if (!url) {
      return null
    }
    return new ConvexReactClient(url)
  }, [url])

  if (!client) {
    return <AuthSessionFallbackProvider>{children}</AuthSessionFallbackProvider>
  }

  return (
    <ConvexProvider client={client}>
      <ConvexAuthProvider client={client}>
        <AuthSessionProvider>{children}</AuthSessionProvider>
      </ConvexAuthProvider>
    </ConvexProvider>
  )
}

