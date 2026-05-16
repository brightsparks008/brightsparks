import type { ReactNode } from "react"

export function ConvexAuthProvider({ children }: { children: ReactNode }) {
  return <>{children}</>
}

export function useAuthActions() {
  return {
    signIn: async () => ({ signingIn: true as const }),
    signOut: async () => undefined,
  }
}

export function useAuthToken() {
  return null
}

