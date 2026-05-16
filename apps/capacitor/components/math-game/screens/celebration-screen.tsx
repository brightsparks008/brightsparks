"use client"

import { useMemo } from "react"
import { motion } from "framer-motion"
import { ArrowRight, CheckCircle2, RotateCcw, Star } from "lucide-react"
import { SceneBackground } from "@/components/math-game/shared-ui"
import { useScreenSize } from "@/hooks/use-screen-size"
import { cn } from "@/lib/utils"

const RESULT_TIERS = [
  {
    min: 90,
    heading: "Nice work",
    message: "You finished this set with strong accuracy.",
    starCount: 3,
    accentClass: "text-amber-500",
    barClass: "bg-amber-500",
    surfaceClass: "border-amber-200 bg-amber-50",
  },
  {
    min: 70,
    heading: "Set complete",
    message: "Good progress. A quick replay can help the tricky parts stick.",
    starCount: 2,
    accentClass: "text-emerald-600",
    barClass: "bg-emerald-600",
    surfaceClass: "border-emerald-200 bg-emerald-50",
  },
  {
    min: 0,
    heading: "Good effort",
    message: "You completed the set. Try it again when you are ready.",
    starCount: 1,
    accentClass: "text-stone-600",
    barClass: "bg-stone-600",
    surfaceClass: "border-stone-200 bg-stone-50",
  },
] as const

export function CelebrationScreen({
  score,
  maxScore,
  levelName,
  puzzleSetTitle,
  isLittleExplorer = false,
  onPlayAgain,
  onBackToSets,
}: {
  score: number
  maxScore: number
  levelName?: string
  puzzleSetTitle?: string
  isLittleExplorer?: boolean
  onPlayAgain: () => void
  onBackToSets: () => void
}) {
  const screen = useScreenSize()
  const isLandscape = screen.isLandscape
  const isCompactPortrait = screen.isPortrait && (screen.height <= 760 || screen.width <= 430)
  const safeMaxScore = Math.max(maxScore, 1)
  const boundedScore = Math.max(0, Math.min(score, safeMaxScore))
  const percentage = Math.round((boundedScore / safeMaxScore) * 100)

  const tier = useMemo(
    () => RESULT_TIERS.find((resultTier) => percentage >= resultTier.min) ?? RESULT_TIERS[2],
    [percentage],
  )

  const title = puzzleSetTitle ?? levelName ?? "Practice set"
  const contextLabel = puzzleSetTitle && levelName ? levelName : undefined

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto px-4 py-6"
      style={{ paddingTop: isCompactPortrait ? "max(2vh, env(safe-area-inset-top))" : undefined }}
    >
      <SceneBackground src="/scenes/scene 1.webp" overlay="rgba(28,25,23,0.34)" />

      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className={cn(
          "relative z-10 w-full rounded-[10px] border border-stone-200 bg-white shadow-[0_2px_8px_rgba(28,25,23,0.16)]",
          isLandscape ? "grid max-w-2xl grid-cols-[1fr_176px] gap-4 p-4" : "max-w-sm p-4 sm:p-5",
        )}
        aria-labelledby="celebration-title"
      >
        <div className={cn("min-w-0", isLandscape ? "pr-1" : "")}>
          <div className="flex items-start gap-3">
            <div
              className={cn(
                "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] border",
                tier.surfaceClass,
              )}
            >
              <CheckCircle2 className={cn("h-5 w-5", tier.accentClass)} aria-hidden="true" />
            </div>

            <div className="min-w-0">
              <h2 id="celebration-title" className="text-xl font-bold text-stone-950">
                {isLittleExplorer ? "You did it" : tier.heading}
              </h2>
              <p className="mt-1 text-sm font-medium text-stone-700">{title}</p>
              {contextLabel ? <p className="mt-0.5 text-xs text-stone-500">{contextLabel}</p> : null}
            </div>
          </div>

          <p className={cn("text-sm leading-6 text-stone-700", isLandscape ? "mt-3" : "mt-4")}>
            {isLittleExplorer ? "You finished the set. Ready for another try or the next set?" : tier.message}
          </p>

          <div className={cn("grid gap-3", isLandscape ? "mt-4 grid-cols-3" : "mt-5 grid-cols-2")}>
            <div className="rounded-[8px] border border-stone-200 bg-stone-50 p-3">
              <p className="text-xs font-medium text-stone-500">Score</p>
              <p className="mt-1 text-lg font-bold text-stone-950">
                {score}
                <span className="text-sm font-semibold text-stone-500"> / {maxScore}</span>
              </p>
            </div>

            <div className="rounded-[8px] border border-stone-200 bg-stone-50 p-3">
              <p className="text-xs font-medium text-stone-500">Accuracy</p>
              <p className="mt-1 text-lg font-bold text-stone-950">{percentage}%</p>
            </div>

            <div
              className={cn(
                "rounded-[8px] border border-stone-200 bg-stone-50 p-3",
                isLandscape ? "" : "col-span-2",
              )}
            >
              <p className="text-xs font-medium text-stone-500">Stars earned</p>
              <div className="mt-2 flex items-center gap-1" aria-label={`${tier.starCount} of 3 stars earned`}>
                {Array.from({ length: 3 }).map((_, index) => (
                  <Star
                    key={index}
                    className={cn("h-5 w-5", index < tier.starCount ? "text-amber-500" : "text-stone-300")}
                    fill={index < tier.starCount ? "currentColor" : "none"}
                    strokeWidth={index < tier.starCount ? 0 : 1.8}
                    aria-hidden="true"
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 h-2 overflow-hidden rounded-[4px] bg-stone-200" aria-hidden="true">
            <motion.div
              className={cn("h-full rounded-[4px]", tier.barClass)}
              initial={{ width: 0 }}
              animate={{ width: `${percentage}%` }}
              transition={{ duration: 0.35, delay: 0.12, ease: "easeOut" }}
            />
          </div>
        </div>

        <div className={cn("grid gap-2", isLandscape ? "content-center" : "mt-5 grid-cols-1 sm:grid-cols-2")}>
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[8px] border border-stone-300 bg-white px-4 py-3 text-sm font-bold text-stone-800 transition-colors active:bg-stone-100"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Play again</span>
          </button>
          <button
            type="button"
            onClick={onBackToSets}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[8px] bg-stone-900 px-4 py-3 text-sm font-bold text-white transition-colors active:bg-stone-700"
          >
            <span>Choose next</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </motion.section>
    </motion.div>
  )
}
