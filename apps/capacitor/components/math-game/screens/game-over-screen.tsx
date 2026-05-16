"use client"

import { motion } from "framer-motion"
import { RotateCcw, Map, Star } from "lucide-react"
import Image from "next/image"
import { SceneBackground } from "@/components/math-game/shared-ui"
import { useScreenSize } from "@/hooks/use-screen-size"
import { cn } from "@/lib/utils"

const ENCOURAGEMENT = [
  "You can do it — try one more time!",
  "So close! Give it another go!",
  "You're getting better every round!",
  "Almost there — let's go again!",
  "Keep trying, you'll get it!",
]

function pickEncouragement(seed?: string) {
  const n = seed ? seed.length % ENCOURAGEMENT.length : 0
  return ENCOURAGEMENT[n] ?? ENCOURAGEMENT[0]!
}

export function GameOverScreen({
  levelName,
  puzzleSetTitle,
  score = 0,
  maxScore = 0,
  starsRemaining = 0,
  maxStars = 3,
  isLittleExplorer = false,
  onTryAgain,
  onGoToLevelMap,
}: {
  levelName?: string
  puzzleSetTitle?: string
  score?: number
  maxScore?: number
  starsRemaining?: number
  maxStars?: number
  isLittleExplorer?: boolean
  onTryAgain: () => void
  onGoToLevelMap: () => void
}) {
  const screen = useScreenSize()
  const isLandscape = screen.isLandscape
  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0
  const encouragement = pickEncouragement(puzzleSetTitle)

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto px-4 py-6"
    >
      <SceneBackground src="/scenes/scene 1.webp" overlay="rgba(0,0,0,0.28)" />

      {/* Single centered layout for all orientations */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: "easeOut", delay: 0.05 }}
        className={cn(
          "relative z-10 w-full",
          isLandscape ? "max-w-xs" : "max-w-sm",
        )}
      >
        {/* Mascot — floats above card */}
        <div className="relative pt-10">
          <motion.div
            initial={{ scale: 0, y: -10 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 240, damping: 16, delay: 0.1 }}
            className="absolute top-0 left-1/2 z-10 -translate-x-1/2"
          >
            {/* Entrance wobble, then gentle float */}
            <motion.div
              initial={{ rotate: -12 }}
              animate={{ rotate: [0, -6, 6, -4, 4, 0], y: [0, -6, 0] }}
              transition={{
                rotate: { duration: 0.7, delay: 0.35, ease: "easeOut" },
                y: { duration: 2.6, repeat: Infinity, ease: "easeInOut", delay: 1.1 },
              }}
              className={cn("relative", isLandscape ? "h-16 w-16" : "h-20 w-20")}
            >
              <Image
                src="/images/mascot-icon.webp"
                alt="Sparky"
                fill
                className="object-contain drop-shadow-lg"
                sizes="80px"
              />
            </motion.div>
          </motion.div>

          {/* Card */}
          <div className="overflow-hidden rounded-xl border border-white/50 bg-white shadow-[0_4px_20px_rgba(0,0,0,0.15)]">
            {/* Stars + title */}
            <div className={cn("px-5 text-center", isLandscape ? "pb-3 pt-9" : "pb-4 pt-12")}>
              {/* Empty stars row */}
              <div className="flex items-center justify-center gap-2">
                {Array.from({ length: maxStars }).map((_, i) => (
                  <motion.div
                    key={i}
                    initial={{ scale: 0, rotate: -20 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{
                      type: "spring",
                      stiffness: 260,
                      damping: 14,
                      delay: 0.3 + i * 0.07,
                    }}
                  >
                    <Star
                      className={cn(
                        isLandscape ? "h-7 w-7" : "h-10 w-10",
                        i < starsRemaining ? "text-amber-400" : "text-slate-200",
                      )}
                      fill="currentColor"
                      strokeWidth={1.2}
                    />
                  </motion.div>
                ))}
              </div>

              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className="mt-3"
              >
                <h2
                  className={cn(
                    "font-black tracking-tight text-slate-900",
                    isLandscape ? "text-xl" : "text-2xl",
                  )}
                >
                  Out of Stars
                </h2>
                {(puzzleSetTitle || levelName) && (
                  <p className="mt-0.5 text-xs font-medium text-slate-400">
                    {puzzleSetTitle ?? ""}
                    {puzzleSetTitle && levelName ? " · " : ""}
                    {levelName ?? ""}
                  </p>
                )}
              </motion.div>
            </div>

            <div className="mx-5 border-t border-slate-100" />

            {/* Body */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.38 }}
              className={cn("px-5", isLandscape ? "pb-4 pt-3" : "pb-5 pt-4")}
            >
              {/* Score bar — Super Learner only */}
              {!isLittleExplorer && maxScore > 0 && (
                <div className="mb-3 rounded-lg border border-slate-100 bg-slate-50 px-4 py-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-semibold text-slate-400">Score</span>
                    <span className="text-lg font-black text-slate-900">
                      {score}
                      <span className="ml-0.5 text-sm font-semibold text-slate-300">
                        / {maxScore}
                      </span>
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                    <motion.div
                      className="h-full rounded-full bg-amber-400"
                      initial={{ width: 0 }}
                      animate={{ width: `${percentage}%` }}
                      transition={{ duration: 0.6, delay: 0.55, ease: "easeOut" }}
                    />
                  </div>
                </div>
              )}

              {/* Encouragement */}
              <p
                className={cn(
                  "text-center font-semibold text-slate-600",
                  isLandscape ? "mb-3 text-sm" : "mb-4 text-base",
                )}
              >
                {encouragement}
              </p>

              {/* Buttons — centered, stacked */}
              <div className="flex flex-col gap-2.5">
                <motion.button
                  type="button"
                  onClick={onTryAgain}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  className={cn(
                    "inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-amber-500 font-black text-white shadow-[0_4px_12px_rgba(245,158,11,0.4)]",
                    isLandscape ? "py-3 text-base" : "py-4 text-lg",
                  )}
                >
                  <RotateCcw className={cn(isLandscape ? "h-4 w-4" : "h-5 w-5")} />
                  Try Again
                </motion.button>

                <motion.button
                  type="button"
                  onClick={onGoToLevelMap}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white py-3 text-sm font-bold text-slate-600"
                >
                  <Map className="h-4 w-4" />
                  Level Map
                </motion.button>
              </div>
            </motion.div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}
