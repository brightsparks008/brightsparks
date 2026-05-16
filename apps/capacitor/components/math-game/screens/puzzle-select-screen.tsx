"use client"

import { motion } from "framer-motion"
import { ChevronLeft, Lock, CheckCircle2, Play, Sparkles, BookOpen } from "lucide-react"
import type { LevelBrowseItem, LevelNode } from "@/lib/hybrid/types"
import { getPuzzleTypeMeta } from "@/components/math-game/puzzle-type-meta"
import { SceneBackground } from "@/components/math-game/shared-ui"

const DIFFICULTY_CONFIG: Record<string, { label: string; color: string; emoji: string }> = {
  EASY: { label: "Easy", color: "from-emerald-400 to-green-500", emoji: "🌱" },
  MEDIUM: { label: "Medium", color: "from-amber-400 to-orange-500", emoji: "⚡" },
  HARD: { label: "Hard", color: "from-rose-400 to-red-500", emoji: "🔥" },
}

const PUZZLE_TYPE_COLORS: Record<string, string> = {
  "image-multichoice": "from-violet-500 to-purple-600",
  "memory-match": "from-pink-500 to-rose-600",
  "pattern-puzzle": "from-cyan-500 to-blue-600",
  "word-pair-matching": "from-emerald-500 to-teal-600",
  "word-scramble": "from-amber-500 to-orange-600",
  "word-search": "from-indigo-500 to-violet-600",
  "word-to-picture-matching": "from-sky-500 to-blue-600",
  "picture-to-picture-matching": "from-fuchsia-500 to-pink-600",
  "image-counter": "from-lime-500 to-green-600",
  "image-arithmetic": "from-orange-500 to-red-600",
}

const PUZZLE_TYPE_EMOJIS: Record<string, string> = {
  "image-multichoice": "🖼️",
  "memory-match": "🃏",
  "pattern-puzzle": "🔄",
  "word-pair-matching": "🔗",
  "word-scramble": "🔤",
  "word-search": "🔍",
  "word-to-picture-matching": "📸",
  "picture-to-picture-matching": "🎯",
  "image-counter": "🔢",
  "image-arithmetic": "➕",
}

export function PuzzleSelectScreen({
  browseItems,
  selectedPathName,
  selectedLevel,
  startError,
  onSelectPuzzleSet,
  onSelectLesson,
  onBackToLevels,
  sceneImage,
}: {
  browseItems: readonly LevelBrowseItem[]
  selectedPathName: string
  selectedLevel: LevelNode | null
  startError?: string | null
  onSelectPuzzleSet: (puzzleSetId: string) => void
  onSelectLesson: (lessonId: string) => void
  onBackToLevels: () => void
  sceneImage?: string
}) {
  const isLittleExplorerPath = selectedPathName.toLowerCase().includes("little")
  const hasLessons = browseItems.some((entry) => entry.kind === "lesson")
  const headerPrompt = hasLessons ? "Choose a lesson or puzzle set" : "Choose a puzzle set"
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="onboarding-screen absolute inset-0 z-20 overflow-hidden"
    >
      {sceneImage && <SceneBackground src={sceneImage} overlay="rgba(10, 18, 32, 0.25)" />}

      <div className="relative z-20 mx-auto flex h-full w-full max-w-2xl flex-col px-4 pb-5 pt-[max(0.8rem,env(safe-area-inset-top))] sm:px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3"
        >
          <motion.button
            type="button"
            onClick={onBackToLevels}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.93 }}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-white/70 bg-white/80 text-slate-700 shadow-[0_6px_18px_rgba(15,23,42,0.18)] backdrop-blur-sm"
            aria-label="Back to levels"
          >
            <ChevronLeft className="h-5 w-5" />
          </motion.button>

          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[clamp(1.15rem,2.5vh,1.5rem)] font-black tracking-[-0.02em] text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.3)]">
              {selectedLevel?.name ?? "Level"} <Sparkles className="mb-0.5 inline h-4 w-4 text-amber-300" />
            </h1>
            <p className="truncate text-xs font-bold text-white/80">
              {selectedPathName} • {headerPrompt}
            </p>
          </div>
        </motion.div>

        {/* Puzzle set cards */}
        <div className="mt-3 min-h-0 flex-1 overflow-y-auto pb-2">
          {startError ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mb-3 flex items-center gap-2 rounded-2xl border-2 border-rose-200 bg-rose-50/95 px-4 py-3 text-sm font-bold text-rose-700 shadow-md"
            >
              <span>⚠️</span>
              {startError}
            </motion.div>
          ) : null}

          {browseItems.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl border-2 border-dashed border-white/40 bg-white/20 px-6 py-10 text-center backdrop-blur-sm"
            >
              <p className="text-4xl">📦</p>
              <p className="mt-3 text-lg font-black text-white">No lessons or puzzle sets yet</p>
              <p className="mt-1 text-sm font-semibold text-white/75">
                New content coming soon!
              </p>
            </motion.div>
          ) : (
            <div className="space-y-3">
              {browseItems.map((entry, index) => {
                  if (entry.kind === "lesson") {
                    const lesson = entry.lesson
                    const isCompleted = lesson.isCompleted === true
                    const isInProgress = lesson.isInProgress === true
                    return (
                      <motion.button
                        key={lesson.id}
                        type="button"
                        onClick={() => onSelectLesson(lesson.id)}
                        initial={{ opacity: 0, y: 18, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ type: "spring", stiffness: 200, damping: 18, delay: index * 0.06 }}
                        whileHover={{ scale: 1.02, y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        className={`relative w-full overflow-hidden rounded-2xl border-2 text-left shadow-[0_8px_28px_rgba(0,0,0,0.15)] backdrop-blur-sm transition-all ${
                          isCompleted
                            ? "border-emerald-200/80 bg-white/95"
                            : "border-white/60 bg-white/92"
                        }`}
                      >
                        <div className="flex items-center gap-3 p-3 sm:p-4">
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-lg sm:h-16 sm:w-16">
                            <BookOpen className="h-7 w-7" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-lg bg-slate-900 px-1.5 text-[10px] font-black text-white">
                                L{lesson.lessonOrder}
                              </span>
                              <p className="truncate text-base font-black text-slate-900 sm:text-lg">
                                {lesson.title}
                              </p>
                            </div>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                                Lesson
                              </span>
                              <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-500">
                                {lesson.questionCount} questions
                              </span>
                              {lesson.hasVideo ? (
                                <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-500">
                                  Video
                                </span>
                              ) : null}
                            </div>
                          </div>

                          <div className="shrink-0">
                            {isCompleted ? (
                              <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-md"
                              >
                                <CheckCircle2 className="h-5 w-5" />
                              </motion.div>
                            ) : isInProgress ? (
                              <motion.div
                                animate={{ scale: [1, 1.08, 1] }}
                                transition={{ type: "tween", ease: "easeInOut", duration: 1.5, repeat: 2 }}
                                className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-md"
                              >
                                <Play className="h-5 w-5" fill="currentColor" />
                              </motion.div>
                            ) : (
                              <motion.div
                                animate={{ scale: [1, 1.06, 1] }}
                                transition={{ type: "tween", ease: "easeInOut", duration: 2, repeat: 1 }}
                                className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-md"
                              >
                                <Play className="h-5 w-5" fill="currentColor" />
                              </motion.div>
                            )}
                          </div>
                        </div>
                      </motion.button>
                    )
                  }
                  const puzzleSet = entry.puzzleSet
                  const puzzleType = getPuzzleTypeMeta(puzzleSet.puzzleType)
                  const difficulty = DIFFICULTY_CONFIG[puzzleSet.difficulty] ?? DIFFICULTY_CONFIG.EASY
                  const typeColor = PUZZLE_TYPE_COLORS[puzzleSet.puzzleType ?? ""] ?? "from-slate-500 to-slate-600"
                  const typeEmoji = PUZZLE_TYPE_EMOJIS[puzzleSet.puzzleType ?? ""] ?? "🧩"
                  const isLocked = puzzleSet.isUnlocked === false
                  const isCompleted = puzzleSet.isCompleted === true
                  const isInProgress = puzzleSet.isInProgress === true

                  return (
                    <motion.button
                      key={puzzleSet.id}
                      type="button"
                      onClick={() => {
                        if (!isLocked) {
                          onSelectPuzzleSet(puzzleSet.id)
                        }
                      }}
                      disabled={isLocked}
                      initial={{ opacity: 0, y: 18, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ type: "spring", stiffness: 200, damping: 18, delay: index * 0.06 }}
                      whileHover={isLocked ? {} : { scale: 1.02, y: -2 }}
                      whileTap={isLocked ? {} : { scale: 0.98 }}
                      className={`relative w-full overflow-hidden rounded-2xl border-2 text-left shadow-[0_8px_28px_rgba(0,0,0,0.15)] backdrop-blur-sm transition-all ${
                        isLocked
                          ? "border-white/20 bg-white/40 opacity-60"
                          : isCompleted
                            ? "border-emerald-200/80 bg-white/95"
                            : "border-white/60 bg-white/92"
                      }`}
                    >
                      <div className="flex items-center gap-3 p-3 sm:p-4">
                        {/* Puzzle type icon circle */}
                        <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${typeColor} text-2xl shadow-lg sm:h-16 sm:w-16 sm:text-3xl`}>
                          {isLocked ? (
                            <Lock className="h-6 w-6 text-white/80" />
                          ) : (
                            <span>{typeEmoji}</span>
                          )}
                        </div>

                        {/* Content */}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-lg bg-slate-900 px-1.5 text-[10px] font-black text-white">
                              {puzzleSet.setOrder}
                            </span>
                            <p className="truncate text-base font-black text-slate-900 sm:text-lg">
                              {puzzleSet.title}
                            </p>
                          </div>

                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            {!isLittleExplorerPath ? (
                              <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                                {puzzleType.label}
                              </span>
                            ) : null}
                            <span className={`rounded-lg bg-gradient-to-r ${difficulty.color} px-2 py-0.5 text-[11px] font-bold text-white`}>
                              {difficulty.emoji} {difficulty.label}
                            </span>
                            <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-500">
                              {puzzleSet.puzzleCount ?? 0} puzzles
                            </span>
                          </div>
                        </div>

                        {/* Status indicator */}
                        <div className="shrink-0">
                          {isLocked ? (
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-200 text-slate-400">
                              <Lock className="h-4 w-4" />
                            </div>
                          ) : isCompleted ? (
                            <motion.div
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-md"
                            >
                              <CheckCircle2 className="h-5 w-5" />
                            </motion.div>
                          ) : isInProgress ? (
                            <motion.div
                              animate={{ scale: [1, 1.08, 1] }}
                              transition={{ type: "tween", ease: "easeInOut", duration: 1.5, repeat: 2 }}
                              className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-md"
                            >
                              <Play className="h-5 w-5" fill="currentColor" />
                            </motion.div>
                          ) : (
                            <motion.div
                              animate={{ scale: [1, 1.06, 1] }}
                              transition={{ type: "tween", ease: "easeInOut", duration: 2, repeat: 1 }}
                              className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${typeColor} text-white shadow-md`}
                            >
                              <Play className="h-5 w-5" fill="currentColor" />
                            </motion.div>
                          )}
                        </div>
                      </div>

                      {isLocked && (
                        <div className="border-t border-slate-200 bg-slate-100/90 px-4 py-1.5 text-[11px] font-semibold text-slate-600">
                          Need 3 stars in previous level
                        </div>
                      )}
                    </motion.button>
                  )
                })}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  )
}
