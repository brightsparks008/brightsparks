"use client"

import { motion } from "framer-motion"
import Image from "next/image"
import Link from "next/link"
import { SceneBackground } from "@/components/math-game/shared-ui"
import type { LearningPathNode } from "@/lib/hybrid/types"
import { useScreenSize } from "@/hooks/use-screen-size"

function getPathStats(path: LearningPathNode) {
  const levelCount = path.levels.length
  const topicCount = new Set(path.levels.flatMap((level) => level.topics.map((topic) => topic.id))).size
  return { levelCount, topicCount }
}

function getPathDescription(path: LearningPathNode, index: number) {
  if (path.description?.trim()) return path.description
  const isValues = path.name.includes("Values")
  const type = isValues ? "Values" : "Math"
  return path.name.includes("Little") ? `${type} for early learners` : `${type} for advanced learners`
}

function getPathStyle(pathName: string) {
  const isValues = pathName.includes("Values")
  if (pathName.includes("Little")) {
    return isValues
      ? "linear-gradient(110deg, rgba(236,72,153,0.92) 0%, rgba(244,63,94,0.88) 100%)" // Pink for values
      : "linear-gradient(110deg, rgba(16,185,129,0.92) 0%, rgba(34,197,94,0.88) 100%)" // Green for math
  } else {
    return isValues
      ? "linear-gradient(110deg, rgba(168,85,247,0.92) 0%, rgba(139,92,246,0.88) 100%)" // Purple for values
      : "linear-gradient(110deg, rgba(56,189,248,0.9) 0%, rgba(59,130,246,0.86) 100%)" // Blue for math
  }
}

export function PersonaSelectScreen({
  learningPaths,
  selectedPathId,
  onSelectPath,
  sceneImage,
}: {
  learningPaths: LearningPathNode[]
  selectedPathId: string | null
  onSelectPath: (pathId: string) => void
  sceneImage?: string
}) {
  const screen = useScreenSize()
  const isCompact =
    (screen.isPortrait && (screen.width <= 430 || screen.height <= 760)) ||
    (screen.isLandscape && screen.height <= 430)
  const sortedPaths = [...learningPaths].sort((a, b) => a.displayOrder - b.displayOrder)
  const showDesignLabLink = process.env.NODE_ENV !== "production"

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.32 }}
      className="onboarding-screen absolute inset-0 z-20"
    >
      {sceneImage && <SceneBackground src={sceneImage} overlay="rgba(255,255,255,0.04)" />}

      <div className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(circle_at_30%_10%,rgba(255,255,255,0.25),transparent_45%),radial-gradient(circle_at_85%_75%,rgba(255,255,255,0.18),transparent_40%)]" />

      <div className="relative z-20 mx-auto flex h-full w-full max-w-5xl flex-col px-3 pb-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: -16, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 16 }}
          className="mx-auto flex items-center gap-2 rounded-full border-2 border-white/80 bg-gradient-to-r from-violet-700 via-purple-600 to-pink-500 px-5 py-2.5 text-center text-[clamp(1rem,2.8vh,2rem)] font-black leading-none tracking-[-0.02em] text-white shadow-[0_10px_30px_rgba(109,40,217,0.35)]"
        >
          <motion.div
            animate={{ rotate: [0, -8, 8, 0] }}
            transition={{ duration: 1.5, repeat: 1, ease: "easeInOut" }}
            className="relative h-8 w-8 shrink-0 sm:h-10 sm:w-10"
          >
            <Image
              src="/images/mascot-icon.webp"
              alt="Sparky"
              fill
              className="object-contain drop-shadow-md"
              sizes="40px"
            />
          </motion.div>
          <span>Pick your adventure! <span className="inline-block align-middle">✨</span></span>
        </motion.div>

        {showDesignLabLink ? (
          <div className="mt-3 flex justify-end">
            <Link
              href="/dev/puzzle-designs"
              className="rounded-lg border border-white/70 bg-white/70 px-3 py-1.5 text-xs font-black uppercase tracking-wide text-slate-700 shadow-sm hover:bg-white/90"
            >
              Design Screens
            </Link>
          </div>
        ) : null}

        <div className="mt-3 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pb-2 sm:mt-5 sm:gap-4">
          {sortedPaths.map((path, index) => {
            const stats = getPathStats(path)
            const isPrimary = index === 0
            const isSelected = path.id === selectedPathId

            return (
              <motion.button
                key={path.id}
                type="button"
                onClick={() => onSelectPath(path.id)}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.26, delay: index * 0.07 }}
                className="relative w-full overflow-hidden rounded-[1.7rem] border-2 border-white/50 text-left text-white shadow-[0_16px_40px_rgba(0,0,0,0.25)] transition-transform hover:scale-[1.01] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/70"
                style={{
                  background: getPathStyle(path.name),
                  minHeight: isCompact ? "calc(64px + 4vh)" : "clamp(100px, 18vh, 150px)",
                }}
              >
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.2),transparent_45%)]" />
                {isSelected ? (
                  <div className="absolute right-3 top-3 rounded-full bg-white/26 px-2.5 py-1 text-xs font-black">
                    Selected
                  </div>
                ) : null}
                {index > 0 && !isSelected ? (
                  <div className="absolute right-3 top-3 rounded-full bg-white/20 px-2.5 py-1 text-xs font-bold text-white/90">
                    Option {index + 1}
                  </div>
                ) : null}

                <div className="relative z-10 flex h-full items-center gap-3 px-4 py-4 sm:gap-5 sm:px-7">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-[1.7rem] shadow-inner shadow-black/20 sm:h-14 sm:w-14">
                    <span>{path.icon || (index === 0 ? "🌱" : "⭐")}</span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-[clamp(1.15rem,3.2vh,2.2rem)] font-black tracking-[-0.02em]">{path.name}</h3>
                    <p className="mt-0.5 text-[clamp(0.8rem,1.7vh,0.95rem)] font-bold text-white/90">
                      {stats.levelCount} levels • {stats.topicCount} topics
                    </p>
                    <p className="mt-1 text-[clamp(0.8rem,1.7vh,1rem)] font-medium text-white/95">
                      {getPathDescription(path, index)}
                    </p>
                  </div>

                  {isPrimary ? (
                    <div className="hidden shrink-0 lg:block">
                      <div className="relative rounded-2xl border-2 border-white/60 bg-white/95 px-4 py-2 text-center text-slate-800 shadow-xl backdrop-blur-md">
                        <p className="text-[1.1rem] font-black leading-none">Start Math!</p>
                      </div>
                    </div>
                  ) : null}
                  {index === 1 ? (
                    <div className="hidden shrink-0 lg:block">
                      <div className="relative rounded-2xl border-2 border-white/60 bg-white/95 px-4 py-2 text-center text-rose-800 shadow-xl backdrop-blur-md">
                        <p className="text-[1.1rem] font-black leading-none">Start Values!</p>
                      </div>
                    </div>
                  ) : null}
                </div>
              </motion.button>
            )
          })}
        </div>
      </div>
    </motion.div>
  )
}
