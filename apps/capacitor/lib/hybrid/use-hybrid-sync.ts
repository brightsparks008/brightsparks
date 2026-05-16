"use client"

import { useEffect, useMemo, useState } from "react"
import { useAuthSession } from "@/lib/auth/auth-session"
import { getHybridRepository } from "@/lib/hybrid/repository"
import type { SyncStatusSnapshot } from "@/lib/hybrid/types"

const FLUSH_INTERVAL_MS = 30_000

export function useHybridSync() {
  const repository = useMemo(() => getHybridRepository(), [])
  const authSession = useAuthSession()
  const [status, setStatus] = useState<SyncStatusSnapshot>({
    isInitialSyncing: true,
    lastContentSyncAt: null,
    hasCachedContent: false,
    pendingOutboxCount: 0,
    isOffline: false,
    isMergingAccountProgress: false,
    lastMergeAt: null,
    lastMergeError: null,
    isMergeDeferred: false,
  })
  const [isReady, setIsReady] = useState(false)
  const [sessionRevision, setSessionRevision] = useState(0)

  useEffect(() => {
    let mounted = true

    const refresh = async () => {
      if (!mounted) return
      const next = await repository.getSyncStatus()
      if (mounted) setStatus(next)
    }

    const bootstrap = async () => {
      try {
        await repository.bootstrapGuest()
        try {
          await repository.syncContent()
        } catch {
          // cache-first behavior: we can still continue from local cache
        }
        await repository.flushOutbox()
      } finally {
        await refresh()
        if (mounted) setIsReady(true)
      }
    }

    void bootstrap()

    const interval = window.setInterval(async () => {
      await repository.flushOutbox()
      await refresh()
    }, FLUSH_INTERVAL_MS)

    const onOnline = async () => {
      try {
        await repository.syncContent()
      } catch {
        // keep cached mode
      }
      await repository.flushOutbox()
      await refresh()
    }

    const onVisible = async () => {
      if (document.visibilityState !== "visible") return
      await repository.flushOutbox()
      await refresh()
    }

    window.addEventListener("online", onOnline)
    document.addEventListener("visibilitychange", onVisible)

    return () => {
      mounted = false
      window.clearInterval(interval)
      window.removeEventListener("online", onOnline)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [repository])

  useEffect(() => {
    let cancelled = false
    const applyAuthSession = async () => {
      await repository.setAuthSession(authSession)
      if (!cancelled) {
        const next = await repository.getSyncStatus()
        if (!cancelled) {
          setStatus(next)
          setSessionRevision((current) => current + 1)
        }
      }
    }
    void applyAuthSession()
    return () => {
      cancelled = true
    }
  }, [authSession, repository])

  return {
    repository,
    status,
    isReady,
    sessionRevision,
    retryAccountProgressMerge: () => repository.retryAccountProgressMerge(),
    resetProgressForDevelopment: () => repository.resetProgressForDevelopment(),
  }
}
