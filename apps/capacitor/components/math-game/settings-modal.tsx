"use client"

import { useEffect, useState } from "react"
import { useAuthActions } from "@convex-dev/auth/react"
import { ConvexHttpClient } from "convex/browser"
import { motion, AnimatePresence } from "framer-motion"
import { Eye, EyeOff, LogIn, LogOut, Music2, RotateCcw, Shield, User, UserCog, UserPlus, Volume2, VolumeX } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { useSound } from "@/hooks/use-sound"
import { useAuthSession } from "@/lib/auth/auth-session"
import { cn } from "@/lib/utils"

type SettingsModalProps = {
  learnerCharacterId: "male" | "female" | null
  learnerDisplayName: string
  syncStatus: {
    isMergingAccountProgress: boolean
    lastMergeError: string | null
    isMergeDeferred: boolean
  }
  onSaveLearnerProfile: (input: { characterId: "male" | "female"; displayName: string }) => Promise<void>
  onRetryMerge: () => Promise<void>
  onResetProgress: () => Promise<void>
  open?: boolean
  onOpenChange?: (open: boolean) => void
  showTrigger?: boolean
  showAccountControls?: boolean
}

type AuthMode = "signIn" | "signUp"
type AccountSummary = {
  userId: string
  name: string | null
  email: string | null
  avatarUrl: string | null
  displayName: string | null
}

function getInitials(value: string | null | undefined) {
  if (!value) return "?"
  const parts = value
    .split(" ")
    .map((part) => part.trim())
    .filter(Boolean)
  if (parts.length === 0) return "?"
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return `${parts[0]!.charAt(0)}${parts[parts.length - 1]!.charAt(0)}`.toUpperCase()
}

function SectionCard({
  children,
  accent = "amber",
}: {
  children: React.ReactNode
  accent?: "amber" | "sky" | "violet"
}) {
  const accentClasses = {
    amber: "from-amber-500/20 to-amber-500/5",
    sky: "from-sky-500/20 to-sky-500/5",
    violet: "from-violet-500/20 to-violet-500/5",
  }
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl bg-white/[0.07] p-4 ring-1 ring-white/10",
      )}
    >
      <div className={cn("pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r", accentClasses[accent])} />
      {children}
    </div>
  )
}

function SectionHeader({
  icon,
  title,
  subtitle,
  badge,
  accent = "amber",
}: {
  icon: React.ReactNode
  title: string
  subtitle: string
  badge?: React.ReactNode
  accent?: "amber" | "sky" | "violet"
}) {
  const iconBgClasses = {
    amber: "bg-amber-500/20 text-amber-400",
    sky: "bg-sky-500/20 text-sky-400",
    violet: "bg-violet-500/20 text-violet-400",
  }
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className={cn("flex h-8 w-8 items-center justify-center rounded-lg", iconBgClasses[accent])}>
          {icon}
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-extrabold leading-tight text-white">{title}</h3>
          <p className="text-[11px] font-semibold leading-tight text-slate-400">{subtitle}</p>
        </div>
      </div>
      {badge}
    </div>
  )
}

export function SettingsModal({
  learnerCharacterId,
  learnerDisplayName,
  syncStatus,
  onSaveLearnerProfile,
  onRetryMerge,
  onResetProgress,
  open: controlledOpen,
  onOpenChange,
  showTrigger = true,
  showAccountControls = true,
}: SettingsModalProps) {
  const isDevelopmentBuild = process.env.NODE_ENV !== "production"
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false)
  const [authMode, setAuthMode] = useState<AuthMode>("signIn")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [authMessage, setAuthMessage] = useState<string | null>(null)
  const [pendingAuth, setPendingAuth] = useState(false)
  const [pendingProfileSave, setPendingProfileSave] = useState(false)
  const [pendingRetryMerge, setPendingRetryMerge] = useState(false)
  const [pendingResetProgress, setPendingResetProgress] = useState(false)
  const [profileCharacterId, setProfileCharacterId] = useState<"male" | "female" | null>(learnerCharacterId)
  const [profileDisplayNameInput, setProfileDisplayNameInput] = useState(
    learnerDisplayName === "learner" ? "" : learnerDisplayName,
  )

  const { signIn, signOut } = useAuthActions()
  const authSession = useAuthSession()
  const [accountSummary, setAccountSummary] = useState<AccountSummary | null>(null)
  const { musicEnabled, musicVolume, setMusicEnabled, setMusicVolume } = useSound()

  const isSignedIn = authSession.isAuthenticated
  const isControlled = typeof controlledOpen === "boolean"
  const open = isControlled ? controlledOpen : uncontrolledOpen

  const setOpen = (nextOpen: boolean) => {
    if (!isControlled) {
      setUncontrolledOpen(nextOpen)
    }
    onOpenChange?.(nextOpen)
  }

  useEffect(() => {
    setProfileCharacterId(learnerCharacterId)
    setProfileDisplayNameInput(learnerDisplayName === "learner" ? "" : learnerDisplayName)
  }, [learnerCharacterId, learnerDisplayName])

  useEffect(() => {
    let cancelled = false

    const loadSummary = async () => {
      if (!authSession.isAuthenticated || !authSession.authToken) {
        if (!cancelled) {
          setAccountSummary(null)
        }
        return
      }

      const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL?.trim()
      if (!convexUrl) {
        if (!cancelled) {
          setAccountSummary(null)
        }
        return
      }

      try {
        const client = new ConvexHttpClient(convexUrl)
        client.setAuth(authSession.authToken)
        const result = (await (client as any).query("students:getCurrentAuthAccountSummary", {})) as AccountSummary | null
        if (!cancelled) {
          setAccountSummary(result)
        }
      } catch {
        if (!cancelled) {
          setAccountSummary(null)
        }
      }
    }

    void loadSummary()
    return () => {
      cancelled = true
    }
  }, [authSession.authToken, authSession.isAuthenticated])

  const handleSubmitAuth = async () => {
    const normalizedEmail = email.trim().toLowerCase()
    if (!normalizedEmail || !password) {
      setAuthError("Email and password are required.")
      return
    }

    setPendingAuth(true)
    setAuthError(null)
    setAuthMessage(null)

    try {
      await signIn("password", {
        flow: authMode,
        email: normalizedEmail,
        password,
      })
      setAuthMessage(
        authMode === "signUp"
          ? "Account created. Syncing your progress now."
          : "Signed in. Syncing your progress now.",
      )
      setPassword("")
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Could not complete authentication.")
    } finally {
      setPendingAuth(false)
    }
  }

  const handleSignOut = async () => {
    setPendingAuth(true)
    setAuthError(null)
    setAuthMessage(null)

    try {
      await signOut()
      setAuthMessage("Signed out. This device keeps local guest progress.")
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Could not sign out right now.")
    } finally {
      setPendingAuth(false)
    }
  }

  const handleRetryMerge = async () => {
    setPendingRetryMerge(true)
    setAuthError(null)
    setAuthMessage(null)

    try {
      await onRetryMerge()
      setAuthMessage("Trying account progress sync again.")
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Retry failed.")
    } finally {
      setPendingRetryMerge(false)
    }
  }

  const handleSaveProfile = async () => {
    if (!profileCharacterId) {
      setAuthError("Please choose a character.")
      return
    }
    setPendingProfileSave(true)
    setAuthError(null)
    setAuthMessage(null)
    try {
      await onSaveLearnerProfile({
        characterId: profileCharacterId,
        displayName: profileDisplayNameInput,
      })
      setAuthMessage("Learner profile updated.")
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Could not save learner profile.")
    } finally {
      setPendingProfileSave(false)
    }
  }

  const handleResetProgress = async () => {
    const shouldReset = window.confirm(
      "Reset learner progress on this device and account? This is for development testing only.",
    )
    if (!shouldReset) {
      return
    }

    setPendingResetProgress(true)
    setAuthError(null)
    setAuthMessage(null)

    try {
      await onResetProgress()
      setAuthMessage("Learner progress has been reset on this device and account.")
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Could not reset progress right now.")
    } finally {
      setPendingResetProgress(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {showTrigger ? (
        <button
          onClick={() => setOpen(true)}
          className="absolute right-3 top-[max(0.45rem,env(safe-area-inset-top))] z-50 rounded-full border-[2px] border-white/60 bg-white/40 p-2.5 text-slate-800 shadow-[0_4px_16px_rgba(0,0,0,0.15)] backdrop-blur-md transition-all hover:scale-105 hover:bg-white/60 sm:right-5 sm:top-[max(0.6rem,env(safe-area-inset-top))] sm:p-3"
          aria-label="Account Settings"
        >
          <UserCog className="h-6 w-6 stroke-[2.5] sm:h-7 sm:w-7" />
        </button>
      ) : null}

      <DialogContent className="flex max-h-[92dvh] flex-col overflow-hidden rounded-2xl border-none bg-slate-900 p-0 text-white shadow-[0_24px_64px_rgba(0,0,0,0.6)] sm:max-w-md">
        {/* Header */}
        <DialogHeader className="relative shrink-0 border-b border-white/8 bg-slate-900/95 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/18 text-amber-300">
              <UserCog className="h-5 w-5 stroke-[2.2]" />
            </div>
            <DialogTitle className="text-left text-base font-black tracking-tight text-white">
              Settings
            </DialogTitle>
          </div>
        </DialogHeader>

        {/* Scrollable content */}
        <div className="flex-1 space-y-3 overflow-y-auto px-5 pb-6 pt-3">

          {/* 1. Account */}
          {showAccountControls ? (
          <SectionCard accent="sky">
            <SectionHeader
              icon={<Shield className="h-4 w-4" />}
              title="Progress sync"
              subtitle={isSignedIn ? "This device is linked." : "Use same account on another device."}
              accent="sky"
              badge={
                isSignedIn ? (
                  <span className="rounded-md bg-emerald-500/25 px-2 py-1 text-[11px] font-bold text-emerald-300">
                    Signed in
                  </span>
                ) : (
                  <span className="rounded-md bg-slate-700/80 px-2 py-1 text-[11px] font-bold text-slate-300">
                    Guest mode
                  </span>
                )
              }
            />

            {isSignedIn ? (
              <div className="mb-3 flex items-center gap-3 rounded-xl border border-slate-600/50 bg-slate-800/60 p-2.5">
                {accountSummary?.avatarUrl ? (
                  <img
                    src={accountSummary.avatarUrl}
                    alt="Account avatar"
                    className="h-10 w-10 rounded-full border border-slate-500 object-cover"
                  />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-500 bg-slate-700 text-xs font-black text-slate-100">
                    {getInitials(accountSummary?.displayName ?? accountSummary?.name ?? accountSummary?.email)}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold text-slate-100">
                    {accountSummary?.displayName ?? accountSummary?.name ?? "Signed in account"}
                  </p>
                  <p className="truncate text-xs font-semibold text-slate-400">
                    {accountSummary?.email ?? "Email unavailable"}
                  </p>
                </div>
              </div>
            ) : null}

            {!isSignedIn ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-950/60 p-1.5">
                  <button
                    onClick={() => setAuthMode("signIn")}
                    className={cn(
                      "rounded-lg py-2 text-sm font-bold transition",
                      authMode === "signIn" ? "bg-slate-100 text-slate-900" : "text-slate-300 hover:bg-slate-800",
                    )}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <LogIn className="h-3.5 w-3.5" />
                      Sign In
                    </span>
                  </button>
                  <button
                    onClick={() => setAuthMode("signUp")}
                    className={cn(
                      "rounded-lg py-2 text-sm font-bold transition",
                      authMode === "signUp" ? "bg-slate-100 text-slate-900" : "text-slate-300 hover:bg-slate-800",
                    )}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <UserPlus className="h-3.5 w-3.5" />
                      Sign Up
                    </span>
                  </button>
                </div>

                <Input
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Email"
                  type="email"
                  className="border-slate-600/70 bg-slate-800/80 text-white placeholder:text-slate-500"
                />
                <div className="relative">
                  <Input
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Password"
                    type={showPassword ? "text" : "password"}
                    className="border-slate-600/70 bg-slate-800/80 pr-12 text-white placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute inset-y-0 right-0 flex h-full w-11 items-center justify-center rounded-r-md text-slate-300 transition hover:bg-slate-700/70 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <Button
                  onClick={handleSubmitAuth}
                  disabled={pendingAuth || authSession.isAuthLoading}
                  className="w-full bg-amber-500 font-bold text-slate-900 shadow-[0_4px_12px_rgba(245,158,11,0.3)] hover:bg-amber-400"
                >
                  {pendingAuth ? "Please wait..." : authMode === "signUp" ? "Create Account" : "Sign In"}
                </Button>
              </div>
            ) : (
              <Button
                onClick={handleSignOut}
                disabled={pendingAuth || authSession.isAuthLoading}
                variant="outline"
                className="w-full border-slate-600/70 bg-slate-800/60 text-white hover:bg-slate-700"
              >
                <span className="inline-flex items-center gap-2">
                  <LogOut className="h-4 w-4" />
                  {pendingAuth ? "Signing out..." : "Sign Out"}
                </span>
              </Button>
            )}

            {syncStatus.isMergingAccountProgress ? (
              <p className="mt-3 text-xs font-semibold text-amber-300">Merging guest progress into your account...</p>
            ) : null}

            {syncStatus.isMergeDeferred ? (
              <p className="mt-3 text-xs font-semibold text-slate-400">
                Merge is deferred while offline. We will retry automatically when connectivity returns.
              </p>
            ) : null}

            {syncStatus.lastMergeError ? (
              <div className="mt-3 rounded-lg border border-rose-400/40 bg-rose-500/15 p-2.5">
                <p className="text-xs font-semibold text-rose-200">{syncStatus.lastMergeError}</p>
                <Button
                  onClick={handleRetryMerge}
                  disabled={pendingRetryMerge || !isSignedIn}
                  variant="outline"
                  size="sm"
                  className="mt-2 border-rose-300/50 bg-transparent text-rose-100 hover:bg-rose-500/20"
                >
                  {pendingRetryMerge ? "Retrying..." : "Retry sync now"}
                </Button>
              </div>
            ) : null}

            {authError ? <p className="mt-3 text-xs font-semibold text-rose-300">{authError}</p> : null}
            {authMessage ? <p className="mt-3 text-xs font-semibold text-emerald-300">{authMessage}</p> : null}

            {isDevelopmentBuild ? (
              <div className="mt-4 rounded-lg border border-amber-300/25 bg-amber-500/10 p-2.5">
                <p className="text-[11px] font-semibold text-amber-200/80">
                  Development only. Clears this device and account learner progress to make test runs repeatable.
                </p>
                <Button
                  onClick={handleResetProgress}
                  disabled={pendingResetProgress || pendingAuth || authSession.isAuthLoading}
                  variant="outline"
                  className="mt-2 w-full border-amber-300/40 bg-transparent text-amber-100 hover:bg-amber-500/20"
                >
                  <span className="inline-flex items-center gap-2">
                    <RotateCcw className="h-4 w-4" />
                    {pendingResetProgress ? "Resetting..." : "Reset Progress"}
                  </span>
                </Button>
              </div>
            ) : null}
          </SectionCard>
          ) : null}

          {/* 2. Learner Profile */}
          {showAccountControls ? (
          <SectionCard accent="violet">
            <SectionHeader
              icon={<User className="h-4 w-4" />}
              title="Learner Profile"
              subtitle="Update the character and name shown in learner mode."
              accent="violet"
            />

            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-950/60 p-1.5">
              <button
                onClick={() => setProfileCharacterId("male")}
                className={cn(
                  "rounded-lg py-2.5 text-sm font-bold transition",
                  profileCharacterId === "male"
                    ? "bg-slate-100 text-slate-900"
                    : "text-slate-300 hover:bg-slate-800",
                )}
              >
                Boy
              </button>
              <button
                onClick={() => setProfileCharacterId("female")}
                className={cn(
                  "rounded-lg py-2.5 text-sm font-bold transition",
                  profileCharacterId === "female"
                    ? "bg-slate-100 text-slate-900"
                    : "text-slate-300 hover:bg-slate-800",
                )}
              >
                Girl
              </button>
            </div>

            <Input
              value={profileDisplayNameInput}
              onChange={(event) => setProfileDisplayNameInput(event.target.value)}
              placeholder="Name (optional)"
              type="text"
              className="mt-3 border-slate-600/70 bg-slate-800/80 text-white placeholder:text-slate-500"
            />
            <p className="mt-2 text-[11px] font-semibold text-slate-500">
              If left empty, learner name defaults to "learner".
            </p>
            <Button
              onClick={handleSaveProfile}
              disabled={pendingProfileSave}
              className="mt-3 w-full bg-emerald-500 font-bold text-white shadow-[0_4px_12px_rgba(16,185,129,0.25)] hover:bg-emerald-400"
            >
              {pendingProfileSave ? "Saving profile..." : "Save Learner Profile"}
            </Button>
          </SectionCard>
          ) : null}

          {/* 3. Background Music */}
          <SectionCard accent="amber">
            <SectionHeader
              icon={<Music2 className="h-4 w-4" />}
              title="Background Music"
              subtitle="Allow background sounds during gameplay."
              accent="amber"
            />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={cn("rounded-full p-2", musicEnabled ? "bg-amber-500/20" : "bg-slate-700/60")}>
                  {musicEnabled ? (
                    <Volume2 className="h-5 w-5 text-amber-400" />
                  ) : (
                    <VolumeX className="h-5 w-5 text-slate-500" />
                  )}
                </div>
                <span className="text-sm font-bold text-slate-200">{musicEnabled ? "On" : "Off"}</span>
              </div>
              <Switch checked={musicEnabled} onCheckedChange={setMusicEnabled} />
            </div>

            <AnimatePresence>
              {musicEnabled && (
                <motion.div
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: "auto", marginTop: 12 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  className="overflow-hidden"
                >
                  <div className="flex w-full gap-2 rounded-2xl bg-slate-950/60 p-2">
                    <button
                      onClick={() => setMusicVolume(0.1)}
                      className={cn(
                        "flex-1 rounded-xl py-3 text-sm font-extrabold shadow-sm transition-all",
                        musicVolume <= 0.15
                          ? "scale-100 bg-amber-500 text-white shadow-amber-500/40"
                          : "scale-95 text-slate-400 hover:bg-slate-800",
                      )}
                    >
                      Low
                    </button>
                    <button
                      onClick={() => setMusicVolume(0.3)}
                      className={cn(
                        "flex-1 rounded-xl py-3 text-sm font-extrabold shadow-sm transition-all",
                        musicVolume > 0.15 && musicVolume <= 0.5
                          ? "scale-100 bg-amber-500 text-white shadow-amber-500/40"
                          : "scale-95 text-slate-400 hover:bg-slate-800",
                      )}
                    >
                      Med
                    </button>
                    <button
                      onClick={() => setMusicVolume(0.8)}
                      className={cn(
                        "flex-1 rounded-xl py-3 text-sm font-extrabold shadow-sm transition-all",
                        musicVolume > 0.5
                          ? "scale-100 bg-amber-500 text-white shadow-amber-500/40"
                          : "scale-95 text-slate-400 hover:bg-slate-800",
                      )}
                    >
                      High
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </SectionCard>
        </div>
      </DialogContent>
    </Dialog>
  )
}
