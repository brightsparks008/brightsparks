"use client"

import { motion } from "framer-motion"
import { CheckCircle2, Home, Lock, Star, Sparkles, AlertTriangle } from "lucide-react"
import Image from "next/image"
import type { LevelNode } from "@/lib/hybrid/types"
import { SceneBackground, getLevelMapLayout } from "@/components/math-game/shared-ui"
import { useScreenSize } from "@/hooks/use-screen-size"

const MAX_STARS = 5
const DONE_MIN_STARS = 4

function isImageMapIcon(mapIcon: string | null | undefined): boolean {
  if (!mapIcon) {
    return false
  }
  const trimmed = mapIcon.trim()
  return (
    trimmed.startsWith("/") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:")
  )
}

function getLevelDisplayName(level: LevelNode | undefined, fallbackOrder: number): string {
  const name = level?.name?.trim()
  return name ? name : `Level ${level?.levelOrder ?? fallbackOrder}`
}

function getLevelBadgeLabel(level: LevelNode | undefined, fallbackOrder: number): string {
  const displayName = getLevelDisplayName(level, fallbackOrder)
  const numberedNameMatch = displayName.match(/^([A-Za-z])[A-Za-z\s-]*(\d+)$/)

  if (numberedNameMatch) {
    return `${numberedNameMatch[1].toUpperCase()}${numberedNameMatch[2]}`
  }

  return `L${level?.levelOrder ?? fallbackOrder}`
}

export function LevelMapScreen({
  selectedPathName,
  availableLevels,
  startError,
  onSelectLevel,
  onBackToPaths,
  sceneImage,
}: {
  selectedPathName: string
  availableLevels: LevelNode[]
  startError?: string | null
  onSelectLevel: (levelId: string) => void
  onBackToPaths: () => void
  sceneImage?: string
}) {
  const screen = useScreenSize()
  const isCompactPortrait = screen.isPortrait && (screen.height <= 760 || screen.width <= 430)
  const { stops, path: pathData } = getLevelMapLayout(availableLevels.length, screen.isPortrait)

  const completedCount = availableLevels.filter(
    (level) => (level.progress?.bestStarsEarned ?? 0) >= DONE_MIN_STARS,
  ).length
  const totalCount = availableLevels.length

  return (
    <motion.div
      initial={{ opacity: 0, y: 34 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -24 }}
      transition={{ duration: 0.28 }}
      className="onboarding-screen absolute inset-0 z-20"
    >
      {sceneImage && <SceneBackground src={sceneImage} overlay="rgba(0,0,0,0.12)" />}

      <motion.button
        type="button"
        onClick={onBackToPaths}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.94 }}
        className="absolute right-[4.55rem] top-[max(0.45rem,env(safe-area-inset-top))] z-40 flex items-center gap-1.5 rounded-lg border border-white/70 bg-white/80 px-3 py-2 text-xs font-bold text-slate-800 shadow-[0_4px_12px_rgba(15,23,42,0.16)] sm:right-[5.15rem] sm:top-[max(0.6rem,env(safe-area-inset-top))] sm:px-3.5 sm:text-sm"
      >
        <Home className="h-4 w-4" />
        World Map
      </motion.button>

      <motion.div
        initial={{ opacity: 0, y: -16, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 18 }}
        className="absolute left-3 top-[max(0.85rem,env(safe-area-inset-top))] z-30 flex items-center gap-2 rounded-xl border-2 border-white/80 bg-gradient-to-r from-emerald-500 to-teal-500 px-3 py-1.5 text-white shadow-[0_8px_24px_rgba(0,0,0,0.22)] sm:left-5 sm:gap-2.5 sm:px-3.5 sm:py-2"
      >
        <motion.div
          initial={{ rotate: -5 }}
          animate={{ rotate: 5 }}
          transition={{ duration: 1, repeat: 1, repeatType: "reverse", ease: "easeInOut" }}
          className="relative h-6 w-6 shrink-0 sm:h-8 sm:w-8"
        >
          <Image
            src="/images/mascot-icon.webp"
            alt="Sparky"
            fill
            className="object-contain drop-shadow-md"
            sizes="44px"
          />
        </motion.div>
        <div>
          <h2 className="text-[clamp(0.82rem,2vh,1.2rem)] font-black leading-none tracking-[-0.01em]">
            {selectedPathName} <Sparkles className="mb-0.5 inline h-3 w-3 text-amber-200" />
          </h2>
          {!isCompactPortrait && !screen.isLandscape && totalCount > 0 ? (
            <p className="mt-0.5 text-[11px] font-bold text-white/85">
              {completedCount}/{totalCount} levels complete
            </p>
          ) : null}
        </div>
      </motion.div>

      {startError ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="pointer-events-none absolute left-3 right-3 top-[max(5rem,calc(env(safe-area-inset-top)+4.2rem))] z-30 flex items-center gap-2 rounded-2xl border-2 border-rose-200 bg-rose-50/95 px-4 py-2.5 text-sm font-bold text-rose-700 shadow-md sm:left-5 sm:right-5"
        >
          <AlertTriangle className="h-4 w-4" />
          {startError}
        </motion.div>
      ) : null}

      <div className="absolute inset-0 z-10">
        <svg className="h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d={pathData} fill="none" stroke="rgba(0,0,0,0.32)" strokeWidth="3.2" strokeLinecap="round" />
          <motion.path
            d={pathData}
            fill="none"
            stroke="rgba(255,255,255,0.96)"
            strokeWidth="2"
            strokeDasharray="3 2.2"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.8, ease: "easeInOut" }}
          />
          {stops.map((stop, index) => (
            <g key={`${stop.x}-${stop.y}-${index}`}>
              <motion.circle
                cx={stop.x}
                cy={stop.y}
                r="5.2"
                fill="none"
                stroke="#fbbf24"
                strokeWidth="0.8"
                opacity="0.8"
                initial={{ scale: 0 }}
                animate={{ scale: [1, 1.25, 1], opacity: [0.8, 0.4, 0.8] }}
                transition={{
                  duration: 2.5,
                  ease: "easeInOut",
                  times: [0, 0.5, 1],
                  repeat: Infinity,
                  repeatType: "loop",
                  repeatDelay: 0,
                  delay: index * 0.15,
                }}
                style={{ transformOrigin: `${stop.x}% ${stop.y}%` }}
              />
              <circle cx={stop.x} cy={stop.y} r="2.15" fill="white" stroke="rgba(0,0,0,0.28)" strokeWidth="0.55" />
            </g>
          ))}
        </svg>
      </div>

      <div className="absolute inset-0 z-20 pointer-events-none">
        {stops.map((stop, index) => {
          const level = availableLevels[index]
          const isLocked = !level || level.isLocked
          const fallbackOrder = index + 1
          const levelDisplayName = getLevelDisplayName(level, fallbackOrder)
          const effectiveStars = Math.max(0, Math.min(MAX_STARS, level?.progress?.bestStarsEarned ?? 0))
          const isDone = !isLocked && level ? effectiveStars >= DONE_MIN_STARS : false
          const needsRetry = !isLocked && level ? effectiveStars > 0 && effectiveStars < DONE_MIN_STARS : false

          return (
            <motion.button
              key={level?.id ?? `locked-${index}`}
              type="button"
              initial={{ opacity: 0, scale: 0, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 250, damping: 16, delay: 0.3 + index * 0.1 }}
              whileHover={isLocked ? {} : { scale: 1.12, y: -8 }}
              whileTap={isLocked ? {} : { scale: 0.94 }}
              onClick={() => !isLocked && level && onSelectLevel(level.id)}
              disabled={isLocked}
              className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center pointer-events-auto"
              style={{ left: `${stop.x}%`, top: `${stop.y}%` }}
            >
              <motion.div
                animate={
                  needsRetry
                    ? {
                        y: [0, -5, 0],
                        scale: [1, 1.04, 1],
                      }
                    : {}
                }
                transition={
                  needsRetry
                    ? {
                        duration: 1.05,
                        ease: "easeInOut",
                        repeat: Infinity,
                      }
                    : undefined
                }
              >
                <div
                  className={`relative flex items-center justify-center rounded-full border-[3px] text-white ${
                    isLocked
                      ? "border-white/40 bg-gradient-to-br from-slate-400 to-slate-500 shadow-[0_10px_25px_rgba(0,0,0,0.25)]"
                      : isDone
                        ? "border-white bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-[0_14px_35px_rgba(4,120,87,0.5)]"
                        : needsRetry
                          ? "border-white bg-gradient-to-br from-orange-400 to-orange-600 shadow-[0_14px_35px_rgba(194,65,12,0.45)]"
                        : "border-white bg-gradient-to-br from-violet-500 to-purple-700 shadow-[0_14px_35px_rgba(79,10,174,0.5)]"
                  }`}
                  style={{
                    width: "clamp(4.5rem, 9vh, 6rem)",
                    height: "clamp(4.5rem, 9vh, 6rem)",
                  }}
                >
                  {isLocked ? (
                    <Lock className="h-[32%] w-[32%] text-white/60" strokeWidth={2.6} />
                  ) : isDone ? (
                    <CheckCircle2 className="h-[36%] w-[36%] text-white" strokeWidth={2.4} />
                  ) : level?.mapIcon ? (
                    isImageMapIcon(level.mapIcon) ? (
                      <div className="relative h-[52%] w-[52%]">
                        <Image
                          src={level.mapIcon}
                          alt={`${level.name} icon`}
                          fill
                          className="object-contain"
                          sizes="56px"
                        />
                      </div>
                    ) : (
                      <span className="text-[clamp(1.4rem,3.1vh,2rem)] leading-none">{level.mapIcon}</span>
                    )
                  ) : (
                    <span className="text-[clamp(1rem,2.4vh,1.3rem)] font-black">
                      {getLevelBadgeLabel(level, fallbackOrder)}
                    </span>
                  )}

                  {isDone && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute -right-1 -top-1 flex items-center justify-center rounded-full bg-amber-400 p-1 shadow-md"
                    >
                      <Star className="h-3 w-3 text-white" fill="currentColor" strokeWidth={0} />
                    </motion.div>
                  )}
                </div>
              </motion.div>

              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 + index * 0.1 }}
                className={`mt-1.5 rounded-full px-2.5 py-0.5 text-[clamp(0.6rem,1.3vh,0.8rem)] font-black shadow-sm ${
                  isLocked
                    ? "bg-black/20 text-white/70"
                    : isDone
                      ? "bg-emerald-600/90 text-white"
                      : needsRetry
                        ? "bg-orange-500/90 text-white"
                      : "bg-black/40 text-white"
                }`}
              >
                {isDone
                  ? `${levelDisplayName} Done`
                  : needsRetry
                    ? `${levelDisplayName} Try Again`
                    : levelDisplayName}
              </motion.span>
              {level?.progress ? (
                <span className="mt-1 flex items-center gap-0.5 rounded-full bg-black/35 px-2 py-1">
                  {Array.from({ length: MAX_STARS }).map((_, starIndex) => {
                    const earned = starIndex < effectiveStars
                    return (
                      <Star
                        key={starIndex}
                        className={`h-3 w-3 ${earned ? "text-amber-400" : "text-white/35"}`}
                        fill={earned ? "currentColor" : "none"}
                        strokeWidth={earned ? 0 : 1.7}
                      />
                    )
                  })}
                </span>
              ) : null}
            </motion.button>
          )
        })}
      </div>
    </motion.div>
  )
}
