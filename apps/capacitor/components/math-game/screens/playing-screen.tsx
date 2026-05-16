"use client"

import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { ChevronLeft, Sparkles, Flame, Zap, Timer, Star, Settings } from "lucide-react"
import { cn } from "@/lib/utils"
import type { PuzzleAnswer, PuzzleTask, VisualTapContext } from "@/types/game-types"
import type { GameScreen, PersonaId } from "@/components/math-game/game-flow"
import { renderPuzzleTaskByType } from "@/components/math-game/renderers/puzzle-renderer-registry"
import {
  canShowTaskGuidedHint,
} from "@/components/math-game/puzzle-task"
import { resolveVisualNarrationClipPath } from "@/components/math-game/use-math-game-controller"

interface PlayingScreenProps {
  isPlaying: boolean
  selectedLevelLabel: string
  selectedPuzzleSetTitle: string
  selectedPuzzleTypeLabel: string
  selectedPersona: PersonaId
  currentLevelRunPoints: number
  levelRunStarsRemaining: number
  maxLevelRunStars: number
  streak: number
  totalQuestions: number
  maxQuestions: number
  task: PuzzleTask | null
  objectsAnimating: boolean
  gameState: GameScreen
  selectedAnswer: PuzzleAnswer | null
  shouldBounceCard: boolean
  shouldShowSpinAnimation: boolean
  shouldShowFlyUpAnimation: boolean
  shouldShowShakeAnimation: boolean
  showGuidedHint: boolean
  streakMilestoneHit: number | null
  questionTimeRemainingSeconds: number | null
  questionTimerLabel: string | null
  showQuestionTimer: boolean
  isQuestionTimerWarning: boolean
  hasQuestionTimerExpired: boolean
  onBack: () => void
  onOpenSettings: () => void
  onAnswer: (answer: PuzzleAnswer) => void
  onVisualItemPress?: (context: VisualTapContext) => void
}

export function shouldRenderQuestionTimer(showQuestionTimer: boolean, questionTimerLabel: string | null): boolean {
  return showQuestionTimer && Boolean(questionTimerLabel)
}

export function getQuestionTimerTone(options: {
  hasQuestionTimerExpired: boolean
  isQuestionTimerWarning: boolean
}): "expired" | "warning" | "default" {
  if (options.hasQuestionTimerExpired) {
    return "expired"
  }

  if (options.isQuestionTimerWarning) {
    return "warning"
  }

  return "default"
}

export function canRepeatPromptNarration(
  task: PuzzleTask | null,
  onVisualItemPress?: (context: VisualTapContext) => void,
): boolean {
  if (!task || !onVisualItemPress) {
    return false
  }

  return resolveVisualNarrationClipPath(task, { target: "prompt", count: 1 }) !== null
}

export function PlayingScreen({
  isPlaying,
  selectedPuzzleSetTitle,
  selectedPersona,
  currentLevelRunPoints,
  levelRunStarsRemaining,
  maxLevelRunStars,
  streak,
  totalQuestions,
  maxQuestions,
  task,
  objectsAnimating,
  gameState,
  selectedAnswer,
  shouldBounceCard,
  shouldShowSpinAnimation,
  shouldShowFlyUpAnimation,
  shouldShowShakeAnimation,
  showGuidedHint,
  streakMilestoneHit,
  questionTimerLabel,
  showQuestionTimer,
  isQuestionTimerWarning,
  hasQuestionTimerExpired,
  onBack,
  onOpenSettings,
  onAnswer,
  onVisualItemPress,
}: PlayingScreenProps) {
  const shouldReduceMotion = useReducedMotion()
  const isPreReaderMode = selectedPersona === "little-explorers"

  const guidedHintEnabled = task ? showGuidedHint && canShowTaskGuidedHint(task) : false

  const progressPercent = maxQuestions > 0 ? Math.min(100, Math.round((totalQuestions / maxQuestions) * 100)) : 0
  const earnedLevelStars = Math.max(0, Math.min(maxLevelRunStars, levelRunStarsRemaining))

  const streakColor = streak >= 5 ? "from-red-500 to-orange-400" : streak >= 3 ? "from-orange-400 to-amber-400" : "from-amber-400 to-yellow-400"
  const streakIcon = streak >= 5 ? Zap : streak >= 3 ? Flame : Sparkles
  const questionTimerTone = getQuestionTimerTone({ hasQuestionTimerExpired, isQuestionTimerWarning })
  const canShowPromptNarrationButton = canRepeatPromptNarration(task, onVisualItemPress)
  const preReaderDotCount = Math.max(1, Math.min(maxQuestions, 10))
  const preReaderCompletedDots = Math.min(
    preReaderDotCount,
    maxQuestions > 0 ? Math.round((totalQuestions / maxQuestions) * preReaderDotCount) : 0,
  )
  const earnedMilestoneStars = earnedLevelStars

  return (
    <div className={cn("relative z-10 flex h-full flex-col", !isPlaying && "invisible")}>
      <header className="shrink-0 px-3 pb-1 pt-[max(0.4rem,env(safe-area-inset-top))] sm:px-6">
        <div className="mx-auto max-w-2xl">
          <div className="flex items-center gap-2">
            <motion.button
              type="button"
              onClick={onBack}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.93 }}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-white/80 bg-white/75 text-slate-700 shadow-[0_4px_12px_rgba(15,23,42,0.15)] backdrop-blur-sm sm:h-9 sm:w-9"
              aria-label="Back to level map"
            >
              <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
            </motion.button>

            {isPreReaderMode ? (
              <>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate text-xs font-black text-slate-900">{selectedPuzzleSetTitle}</p>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: preReaderDotCount }).map((_, index) => (
                      <div
                        key={index}
                        className={cn(
                          "h-2.5 rounded-full transition-all duration-300",
                          index < preReaderCompletedDots ? "flex-1 bg-emerald-400" : "flex-[0.6] bg-white/45",
                        )}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-0.5 rounded-xl border border-amber-100 bg-white/75 px-1.5 py-1">
                  {Array.from({ length: maxLevelRunStars }).map((_, index) => (
                    <Star
                      key={index}
                      className={cn("h-3.5 w-3.5", index < earnedLevelStars ? "text-amber-400" : "text-slate-300")}
                      fill={index < earnedLevelStars ? "currentColor" : "none"}
                      strokeWidth={index < earnedLevelStars ? 0 : 1.8}
                    />
                  ))}
                </div>

                {shouldRenderQuestionTimer(showQuestionTimer, questionTimerLabel) ? (
                  <span
                    aria-label="Question timer"
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-xs font-semibold tabular-nums",
                      questionTimerTone === "expired"
                        ? "border-rose-300 bg-rose-50 text-rose-700"
                        : questionTimerTone === "warning"
                          ? "border-amber-300 bg-amber-50 text-amber-700"
                          : "border-slate-200 bg-white/90 text-slate-700",
                    )}
                  >
                    <Timer className="h-3.5 w-3.5" />
                    {questionTimerLabel}
                  </span>
                ) : null}

                <motion.div
                  layout
                  className="flex shrink-0 items-center gap-1 rounded-xl border-2 border-amber-200/80 bg-gradient-to-r from-amber-50 to-yellow-50 px-2 py-1 shadow-[0_4px_14px_rgba(217,119,6,0.2)]"
                >
                  <motion.span
                    key={earnedMilestoneStars}
                    initial={shouldReduceMotion ? false : { scale: 1.2 }}
                    animate={{ scale: 1 }}
                    className="text-xs font-black text-slate-900"
                  >
                    {earnedMilestoneStars}
                  </motion.span>
                </motion.div>
              </>
            ) : (
              <>
                <p className="min-w-0 shrink truncate text-xs font-black text-slate-900 sm:text-sm">
                  {selectedPuzzleSetTitle}
                </p>

                <div className="relative min-w-0 flex-1">
                  <div className="relative h-3 overflow-hidden rounded-full border border-white/60 bg-white/40 shadow-inner">
                    <motion.div
                      className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-violet-500"
                      initial={{ width: 0 }}
                      animate={{ width: `${progressPercent}%` }}
                      transition={shouldReduceMotion ? { duration: 0 } : { type: "spring", stiffness: 80, damping: 15 }}
                    />
                    {progressPercent > 0 && (
                      <motion.div
                        className="absolute inset-y-0 left-0 overflow-hidden rounded-full"
                        style={{ width: `${progressPercent}%` }}
                      >
                        <motion.div
                          className="h-full w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent"
                          animate={shouldReduceMotion ? undefined : { x: ["-120%", "220%"] }}
                          transition={shouldReduceMotion ? undefined : { duration: 1.2, repeat: Infinity, ease: "linear" }}
                        />
                      </motion.div>
                    )}
                  </div>
                </div>

                <span className="shrink-0 text-xs font-black text-slate-700">
                  {totalQuestions}/{maxQuestions}
                </span>

                {shouldRenderQuestionTimer(showQuestionTimer, questionTimerLabel) ? (
                  <span
                    aria-label="Question timer"
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-xs font-semibold tabular-nums",
                      questionTimerTone === "expired"
                        ? "border-rose-300 bg-rose-50 text-rose-700"
                        : questionTimerTone === "warning"
                          ? "border-amber-300 bg-amber-50 text-amber-700"
                          : "border-slate-200 bg-white/90 text-slate-700",
                    )}
                  >
                    <Timer className="h-3.5 w-3.5" />
                    {questionTimerLabel}
                  </span>
                ) : null}

                <motion.div
                  layout
                  className="flex shrink-0 items-center gap-1 rounded-xl border-2 border-amber-200/80 bg-gradient-to-r from-amber-50 to-yellow-50 px-2 py-1 shadow-[0_4px_14px_rgba(217,119,6,0.2)]"
                >
                  <motion.span
                    key={currentLevelRunPoints}
                    initial={shouldReduceMotion ? false : { scale: 1.3, color: "#f59e0b" }}
                    animate={{ scale: 1, color: "#1e293b" }}
                    className="text-xs font-black text-slate-900"
                  >
                    {currentLevelRunPoints}
                  </motion.span>
                </motion.div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white/90 px-2 py-1 text-xs font-semibold text-slate-700">
                  <Star className="h-3.5 w-3.5 text-amber-500" fill="currentColor" strokeWidth={0} />
                  {earnedLevelStars}/{maxLevelRunStars}
                </span>
              </>
            )}

            <AnimatePresence>
              {streak >= 2 && (
                <motion.div
                  initial={{ scale: 0, opacity: 0, x: -8 }}
                  animate={{ scale: 1, opacity: 1, x: 0 }}
                  exit={{ scale: 0, opacity: 0, x: -8 }}
                  className={cn(
                    "flex shrink-0 items-center gap-1 rounded-xl border-2 border-white/70 px-2 py-1 text-white shadow-[0_4px_14px_rgba(0,0,0,0.2)]",
                    `bg-gradient-to-r ${streakColor}`,
                  )}
                >
                  {(() => {
                    const StreakIcon = streakIcon
                    return <StreakIcon className="h-3 w-3" />
                  })()}
                  <span className="text-[10px] font-black">{streak}x</span>
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              type="button"
              onClick={onOpenSettings}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.93 }}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-white/80 bg-white/75 text-slate-700 shadow-[0_4px_12px_rgba(15,23,42,0.15)] backdrop-blur-sm sm:h-9 sm:w-9"
              aria-label="Open settings"
            >
              <Settings className="h-4 w-4 sm:h-5 sm:w-5" />
            </motion.button>
          </div>
        </div>
      </header>

      {/* Streak milestone celebration toast */}
      <AnimatePresence>
        {streakMilestoneHit !== null && (
          <motion.div
            initial={{ opacity: 0, y: -30, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.8 }}
            transition={{ type: "spring", stiffness: 300, damping: 18 }}
            className="absolute left-1/2 top-[max(3.5rem,calc(env(safe-area-inset-top)+3rem))] z-50 -translate-x-1/2"
          >
            <div className="flex items-center gap-2 rounded-2xl border-2 border-white/80 bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-400 px-5 py-3 shadow-[0_10px_30px_rgba(245,158,11,0.4)]">
              <motion.span
                animate={{ rotate: [0, -15, 15, 0], scale: [1, 1.2, 1] }}
                transition={{ duration: 0.6, repeat: 2 }}
                className="text-2xl"
              >
                {streakMilestoneHit >= 10 ? "🏆" : streakMilestoneHit >= 5 ? "🔥" : "⚡"}
              </motion.span>
              <div className="text-white">
                <p className="text-sm font-black">{streakMilestoneHit}x STREAK!</p>
                <p className="text-[10px] font-bold text-white/80">
                  {streakMilestoneHit >= 10 ? "UNSTOPPABLE!" : streakMilestoneHit >= 5 ? "ON FIRE!" : "NICE COMBO!"}
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="min-h-0 flex-1 overflow-hidden px-[2%] pb-[1%] sm:px-[3%]">
        <div className="mx-auto flex h-full max-h-full w-full max-w-4xl flex-col items-center justify-center gap-[2%] py-[1%]">
          <div className="min-h-0 w-full flex-1">
            <AnimatePresence mode="wait">
              {task
                ? renderPuzzleTaskByType(task.type, {
                    task,
                    isAnimating: objectsAnimating,
                    onAnswer,
                    disabled: gameState !== "playing",
                    showResult: gameState === "correct" || gameState === "incorrect",
                    selectedAnswer,
                    shouldBounce: shouldBounceCard,
                    shouldSpinEmojis: shouldShowSpinAnimation,
                    shouldFlyUpEmojis: shouldShowFlyUpAnimation,
                    shouldShakeEmojis: shouldShowShakeAnimation,
                    showGuidedHint: guidedHintEnabled,
                    isPreReaderMode,
                    isPromptNarrating: false,
                    activeNarratedOptionKey: null,
                    onRepeatPrompt: canShowPromptNarrationButton
                      ? () => onVisualItemPress?.({ target: "prompt", count: 1 })
                      : undefined,
                    onVisualItemPress,
                  })
                : null}
            </AnimatePresence>
          </div>
        </div>
      </main>
    </div>
  )
}
