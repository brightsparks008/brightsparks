"use client"

import { useAuthToken } from "@convex-dev/auth/react"
import { useConvexAuth } from "convex/react"
import { createContext, useContext, useMemo, type ReactNode } from "react"

export interface CapacitorAuthSessionState {
  isAuthenticated: boolean
  isAuthLoading: boolean
  authToken: string | null
}

const defaultSession: CapacitorAuthSessionState = {
  isAuthenticated: false,
  isAuthLoading: false,
  authToken: null,
}

const AuthSessionContext = createContext<CapacitorAuthSessionState>(defaultSession)

export function AuthSessionFallbackProvider({ children }: { children: ReactNode }) {
  return <AuthSessionContext.Provider value={defaultSession}>{children}</AuthSessionContext.Provider>
}

export function AuthSessionProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useConvexAuth()
  const authToken = useAuthToken()

  const value = useMemo(
    () => ({
      isAuthenticated,
      isAuthLoading: isLoading,
      authToken,
    }),
    [authToken, isAuthenticated, isLoading],
  )

  return <AuthSessionContext.Provider value={value}>{children}</AuthSessionContext.Provider>
}

export function useAuthSession() {
  return useContext(AuthSessionContext)
}

